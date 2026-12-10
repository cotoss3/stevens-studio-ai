import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient, SupabaseClient } from "@supabase/supabase-js";


async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // Helper to lazily initialize Supabase admin client
  let supabaseAdmin: SupabaseClient | null = null;
  function getSupabaseAdmin(): SupabaseClient {
    if (!supabaseAdmin) {
      const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
      if (!url || !serviceKey) {
        console.warn("ADVERTENCIA: SUPABASE_URL o llaves de Supabase no configuradas en las variables de entorno.");
      }
      supabaseAdmin = createClient(url || 'https://placeholder.supabase.co', serviceKey || 'placeholder', {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    }
    return supabaseAdmin;
  }



  // Helper to lazily initialize Gemini client
  let ai: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is required");
      }
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return ai;
  }

  // Helper that executes with exponential backoff for 429 Rate Limits / Quotas and 503 High Demand / UNAVAILABLE
  async function executeWithRetry<T>(
    fn: () => Promise<T>,
    maxAttempts = 4,
    baseDelayMs = 1500
  ): Promise<T> {
    let attempt = 1;
    while (true) {
      try {
        return await fn();
      } catch (error: any) {
        const errorMsg = error.message || '';
        const status = error.status || error.statusCode || error.code;
        const isTransient = 
          status === 429 ||
          status === 503 ||
          status === 502 ||
          status === 504 ||
          errorMsg.includes('429') ||
          errorMsg.includes('503') ||
          errorMsg.includes('RESOURCE_EXHAUSTED') ||
          errorMsg.includes('UNAVAILABLE') ||
          errorMsg.toLowerCase().includes('too many requests') ||
          errorMsg.toLowerCase().includes('quota') ||
          errorMsg.toLowerCase().includes('high demand') ||
          errorMsg.toLowerCase().includes('temporarily');

        if (isTransient && attempt < maxAttempts) {
          const delay = baseDelayMs * Math.pow(2, attempt - 1) + Math.random() * 500;
          console.warn(`[Transient ${status || 'Error'}] Retrying attempt ${attempt}/${maxAttempts} in ${Math.round(delay)}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          attempt++;
        } else {
          throw error;
        }
      }
    }
  }


  // Supabase Admin and validation endpoints
  app.get("/api/products/validate/:upc", async (req, res) => {
    try {
      const { upc } = req.params;
      const supabase = getSupabaseAdmin();
      
      // 1. Verificar en tabla de fotos nuevas (products)
      const { data: dataProducts, error: errProducts } = await supabase
        .from('products')
        .select('id')
        .eq('upc', upc)
        .limit(1);

      if (errProducts) throw errProducts;
      
      // 2. Verificar en tabla de inventario histórico (published_upcs)
      const { data: dataPublished, error: errPublished } = await supabase
        .from('published_upcs')
        .select('upc')
        .eq('upc', upc)
        .maybeSingle();
        
      if (errPublished) throw errPublished;

      // Si existe en CUALQUIERA de las dos, bloqueamos.
      const exists = (Array.isArray(dataProducts) ? dataProducts.length > 0 : !!dataProducts) || !!dataPublished;

      return res.json({ exists });
    } catch (error: any) {
      console.error("Error in validate endpoint:", error);
      return res.json({ exists: false, error: error.message });
    }
  });

  app.post("/api/admin/create-user", async (req, res) => {
    try {
      const { email, password, name, role } = req.body;
      if (!email || !password || !name || !role) {
        return res.status(400).json({ error: "Faltan campos obligatorios" });
      }

      const supabase = getSupabaseAdmin();

      // Create in Supabase Auth
      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name }
      });

      if (authError) throw authError;
      if (!authUser.user) throw new Error("No se pudo crear el usuario en la autenticación.");

      // Upsert role and name in profiles table (handles both cases: with or without DB trigger)
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: authUser.user.id,
          email,
          name,
          role
        });

      if (profileError) {
        // Rollback auth user creation if profile creation fails
        await supabase.auth.admin.deleteUser(authUser.user.id);
        throw profileError;
      }

      return res.json({ success: true, userId: authUser.user.id });
    } catch (error: any) {
      console.error("Error creating user:", error);
      return res.status(500).json({ error: error.message || "Error al crear usuario" });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .limit(100);

      if (error) throw error;
      
      // Map to fields matching what frontend expects (matching Appwrite format for user list)
      const mappedUsers = (data || []).map(u => ({
        $id: u.id,
        userId: u.id,
        name: u.name,
        email: u.email,
        role: u.role
      }));
      return res.json(mappedUsers);
    } catch (error: any) {
      console.error("Error listing users:", error);
      return res.status(500).json({ error: error.message || "Error al obtener usuarios" });
    }
  });

  app.post("/api/admin/delete-user", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "Falta userId" });
      }

      const supabase = getSupabaseAdmin();

      // Delete user profile in db (cascade might handle it, but let's do it manually)
      await supabase.from('profiles').delete().eq('id', userId);

      // Delete from Auth
      const { error } = await supabase.auth.admin.deleteUser(userId);

      if (error) throw error;
      return res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting user:", error);
      return res.status(500).json({ error: error.message || "Error al eliminar usuario" });
    }
  });

  app.post("/api/admin/update-user", async (req, res) => {
    try {
      const { userId, name, email, role, password } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "Falta userId" });
      }

      const supabase = getSupabaseAdmin();

      // 1. Update Auth user if email, password or metadata changes
      const authUpdatePayload: any = {};
      if (email && email.trim()) authUpdatePayload.email = email.trim();
      if (password && password.trim().length >= 8) authUpdatePayload.password = password.trim();
      if (name && name.trim()) authUpdatePayload.user_metadata = { name: name.trim() };

      if (Object.keys(authUpdatePayload).length > 0) {
        const { error: authErr } = await supabase.auth.admin.updateUserById(userId, authUpdatePayload);
        if (authErr) throw authErr;
      }

      // 2. Update Profile row in Supabase database
      const profileUpdatePayload: any = {};
      if (name && name.trim()) profileUpdatePayload.name = name.trim();
      if (email && email.trim()) profileUpdatePayload.email = email.trim();
      if (role && (role === 'admin' || role === 'user')) profileUpdatePayload.role = role;

      if (Object.keys(profileUpdatePayload).length > 0) {
        const { error: profileErr } = await supabase
          .from('profiles')
          .update(profileUpdatePayload)
          .eq('id', userId);
        if (profileErr) throw profileErr;
      }

      return res.json({ success: true });
    } catch (error: any) {
      console.error("Error updating user:", error);
      return res.status(500).json({ error: error.message || "Error al actualizar perfil del colaborador" });
    }
  });

  /**
   * Borrado suave: marca las fotos como eliminadas en vez de borrarlas.
   * Asi el historial de reportes se conserva y el UPC sigue bloqueado.
   * Si la columna deleted_at todavia no existe, cae a un DELETE real.
   */
  async function softDeleteProducts(supabase: any, docIds: string[]) {
    const { error } = await supabase
      .from('products')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', docIds);

    if (!error) return { softDeleted: true };

    const missingColumn = error.code === '42703' || /deleted_at/i.test(error.message || '');
    if (!missingColumn) throw error;

    console.warn(
      "[products] La columna deleted_at no existe: se borran las filas de forma definitiva " +
      "y se pierde el historial de reportes. Ejecuta la migracion indicada en MEMORIA.md."
    );
    const { error: delErr } = await supabase.from('products').delete().in('id', docIds);
    if (delErr) throw delErr;
    return { softDeleted: false };
  }

  app.get("/api/admin/reports", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const supabase = getSupabaseAdmin();

      // List all profiles
      const { data: users, error: usersErr } = await supabase
        .from('profiles')
        .select('*')
        .limit(100);

      if (usersErr) throw usersErr;

      const reports = [];
      for (const u of (users || [])) {
        // Query products total matching this user_id
        let query = supabase
          .from('products')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', u.id);
          
        if (startDate) query = query.gte('created_at', startDate as string);
        if (endDate) {
          const end = new Date(endDate as string);
          end.setHours(23, 59, 59, 999);
          query = query.lte('created_at', end.toISOString());
        }

        const { count, error: countErr } = await query;

        if (countErr) throw countErr;

        reports.push({
          userId: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          count: count || 0
        });
      }

      // Add a report for photos taken without a valid user_id
      const { count: anonCount, error: anonErr } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .is('user_id', null);

      if (!anonErr && anonCount && anonCount > 0) {
        reports.push({
          userId: '',
          name: 'Sin Usuario / Anónimo',
          email: '-',
          role: 'user',
          count: anonCount
        });
      }

      return res.json(reports);
    } catch (error: any) {
      console.error("Error generating report:", error);
      return res.status(500).json({ error: error.message || "Error al generar reportes" });
    }
  });

  app.get("/api/admin/products", async (req, res) => {
    try {
      const supabase = getSupabaseAdmin();
      const startDate = typeof req.query.startDate === 'string' ? req.query.startDate.trim() : '';
      const endDate = typeof req.query.endDate === 'string' ? req.query.endDate.trim() : '';

      const mapProduct = (p: any) => ({
        $id: p.id,
        upc: p.upc,
        imageUrl: p.image_url,
        fileId: p.file_path, // Storage file path
        imageUrl2: p.image_url_2 || null,
        fileId2: p.file_path_2 || null,
        imageUrl3: p.image_url_3 || null,
        fileId3: p.file_path_3 || null,
        userName: p.user_name,
        createdAt: p.created_at,
        title: p.title || '',
        description: p.description || '',
        transcription: p.transcription || ''
      });

      const applyDateFilters = (query: any) => {
        if (startDate) query = query.gte('created_at', `${startDate}T00:00:00.000Z`);
        if (endDate) query = query.lte('created_at', `${endDate}T23:59:59.999Z`);
        return query;
      };

      // Modo paginado del servidor: devuelve solo la pagina solicitada + conteo total exacto
      // (evita limites de 1000 filas de Supabase y limites de payload en Vercel)
      if (req.query.page !== undefined) {
        const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
        const pageSize = Math.min(1000, Math.max(1, parseInt(req.query.pageSize as string, 10) || 20));
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        let query = supabase
          .from('products')
          .select('*', { count: 'exact' })
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, to);
        query = applyDateFilters(query);

        let { data, count, error } = await query;

        if (error && (error.code === '42703' || /deleted_at/i.test(error.message || ''))) {
          console.warn("[products] deleted_at no existe todavia; listando sin filtro.");
          let fallbackQuery = supabase
            .from('products')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .range(from, to);
          fallbackQuery = applyDateFilters(fallbackQuery);
          ({ data, count, error } = await fallbackQuery);
        }

        if (error) throw error;

        const total = count ?? 0;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        return res.json({
          items: (data || []).map(mapProduct),
          total,
          page,
          pageSize,
          totalPages
        });
      }

      // Modo completo (compatibilidad): pagina internamente en bloques de 1000
      const rawLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 0;
      const maxRows = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : Infinity;
      const PAGE_SIZE = 1000;

      const allRows: any[] = [];
      let useDeletedAtFilter = true;
      let from = 0;

      while (allRows.length < maxRows) {
        const batchSize = Math.min(PAGE_SIZE, maxRows - allRows.length);
        let query = supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + batchSize - 1);

        if (useDeletedAtFilter) {
          query = query.is('deleted_at', null);
        }
        query = applyDateFilters(query);

        const { data, error } = await query;

        // Si la columna deleted_at aun no existe, reintentar sin ese filtro
        if (error && useDeletedAtFilter && (error.code === '42703' || /deleted_at/i.test(error.message || ''))) {
          console.warn("[products] deleted_at no existe todavia; listando sin filtro.");
          useDeletedAtFilter = false;
          from = 0;
          allRows.length = 0;
          continue;
        }

        if (error) throw error;

        const rows = data || [];
        allRows.push(...rows);

        if (rows.length < batchSize) break;
        from += rows.length;
      }

      return res.json(allRows.map(mapProduct));
    } catch (error: any) {
      console.error("Error listing products:", error);
      return res.status(500).json({ error: error.message || "Error al obtener productos" });
    }
  });

  app.post("/api/admin/delete-product", async (req, res) => {
    try {
      const { docId, fileId } = req.body;
      if (!docId) {
        return res.status(400).json({ error: "Falta docId" });
      }

      const supabase = getSupabaseAdmin();

      // Leer el UPC ANTES de borrar: aunque la foto se elimine, el codigo debe
      // quedar registrado en el inventario para impedir que se duplique.
      const { data: prod, error: readErr } = await supabase
        .from('products')
        .select('*')
        .eq('id', docId)
        .maybeSingle();
      if (readErr) throw readErr;

      // Borrado suave: conserva el registro para reportes y para evitar duplicados
      await softDeleteProducts(supabase, [docId]);

      // Conservar el UPC como publicado
      const upcToKeep = prod?.upc ? String(prod.upc).trim() : null;
      if (upcToKeep) {
        const { error: keepErr } = await supabase
          .from('published_upcs')
          .upsert([{ upc: upcToKeep }], { onConflict: 'upc', ignoreDuplicates: true });
        if (keepErr) console.error("[delete-product] no se pudo conservar el UPC:", keepErr);
        else console.log("[delete-product] UPC conservado en inventario:", upcToKeep);
      }

      // Delete from storage
      // Foto 1 + fotos extra (_2, _3): ninguna debe quedar huérfana en el storage
      const filesToRemove = [fileId, prod?.file_path_2, prod?.file_path_3].filter(Boolean);
      if (filesToRemove.length > 0) {
        try {
          await supabase.storage.from('product-photos').remove(filesToRemove);
        } catch (storageErr: any) {
          console.warn("Storage deletion error (might have been deleted already):", storageErr.message);
        }
      }

      return res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting product:", error);
      return res.status(500).json({ error: error.message || "Error al eliminar producto" });
    }
  });

  app.post("/api/admin/delete-products-mass", async (req, res) => {
    try {
      const { items } = req.body; // Array of { docId, fileId }
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Faltan items para eliminar" });
      }

      const supabase = getSupabaseAdmin();
      const docIds = items.map((i: any) => i.docId).filter(Boolean);
      const fileIds: string[] = items.map((i: any) => i.fileId).filter(Boolean);

      // Leer los UPCs ANTES de borrar para conservarlos en el inventario (en bloques para soportar >1000)
      const upcsSet = new Set<string>();
      const CHUNK = 200;
      for (let i = 0; i < docIds.length; i += CHUNK) {
        const chunk = docIds.slice(i, i + CHUNK);
        const { data: prods, error: readErr } = await supabase
          .from('products')
          .select('*')
          .in('id', chunk);
        if (readErr) throw readErr;
        for (const p of (prods || [])) {
          for (const extraPath of [p.file_path_2, p.file_path_3]) {
            if (extraPath) fileIds.push(extraPath);
          }
          const u = String(p.upc || '').trim();
          if (u) upcsSet.add(u);
        }
      }
      const upcsToKeep = Array.from(upcsSet);

      // Borrado suave masivo en bloques
      for (let i = 0; i < docIds.length; i += CHUNK) {
        await softDeleteProducts(supabase, docIds.slice(i, i + CHUNK));
      }

      // Conservar los UPCs como publicados en bloques
      if (upcsToKeep.length > 0) {
        for (let i = 0; i < upcsToKeep.length; i += 500) {
          const batch = upcsToKeep.slice(i, i + 500).map(upc => ({ upc }));
          const { error: keepErr } = await supabase
            .from('published_upcs')
            .upsert(batch, { onConflict: 'upc', ignoreDuplicates: true });
          if (keepErr) console.error("[delete-products-mass] no se pudieron conservar los UPCs:", keepErr);
        }
        console.log(`[delete-products-mass] ${upcsToKeep.length} UPCs conservados en inventario`);
      }

      // Mass delete from Storage in chunks
      if (fileIds.length > 0) {
        for (let i = 0; i < fileIds.length; i += CHUNK) {
          try {
            await supabase.storage.from('product-photos').remove(fileIds.slice(i, i + CHUNK));
          } catch (storageErr: any) {
            console.warn("Storage mass deletion error:", storageErr.message);
          }
        }
      }

      return res.json({ success: true });
    } catch (error: any) {
      console.error("Error mass deleting products:", error);
      return res.status(500).json({ error: error.message || "Error al eliminar masivamente" });
    }
  });

  // API endpoints FIRST
  app.post("/api/gemini/extract-upc", async (req, res) => {
    try {
      const { base64Image } = req.body;
      if (!base64Image) {
        return res.status(400).json({ error: "Falta la imagen" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.error("GEMINI_API_KEY no está configurada en las variables de entorno del servidor.");
        return res.status(500).json({ error: "La API Key de Gemini no está configurada en el servidor. Por favor, asegúrese de agregarla en Settings > Secrets." });
      }

      const candidateModels = [
        process.env.GEMINI_UPC_MODEL || 'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-flash-latest'
      ];
      const uniqueModels = Array.from(new Set(candidateModels));
      const cleanBase64 = base64Image.split(',')[1] || base64Image;

      let result: string | null = null;
      let lastError: any = null;

      for (const currentModel of uniqueModels) {
        try {
          result = await executeWithRetry(async () => {
            const client = getGeminiClient();
            const response = await client.models.generateContent({
              model: currentModel,
              contents: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: cleanBase64,
                    },
                  },
                  {
                    text: "Read the barcode number (digits printed below the bars) in this image with 100% precision. Keep all leading zeros. Do not confuse 0/8, 5/6, 1/7, or 3/8. Only return the exact alphanumeric/numeric code string with no spaces or extra text. If multiple codes appear, return the main product EAN-13/UPC-A/SKU barcode. If no code is readable, reply with 'NOT_FOUND'.",
                  },
                ],
              },
              config: {
                maxOutputTokens: 50,
                temperature: 0.1,
              }
            });

            const textOutput = response.text?.trim() || 'NOT_FOUND';
            if (textOutput === 'NOT_FOUND') {
              throw new Error("No se detectó el código UPC. Intenta de nuevo o digítalo.");
            }
            return textOutput.replace(/[^0-9A-Z]/gi, '');
          }, 2, 800);

          if (result) break;
        } catch (modelErr: any) {
          console.warn(`[extract-upc] Modelo ${currentModel} falló:`, modelErr.message || modelErr);
          lastError = modelErr;
          if (modelErr.message && modelErr.message.includes("No se detectó el código UPC")) {
            throw modelErr; // Si la imagen simplemente no tiene código, no reintentar otros modelos
          }
        }
      }

      if (!result) {
        throw lastError || new Error("No se pudo extraer el UPC.");
      }

      return res.json({ upc: result });
    } catch (error: any) {
      console.error("Error in extract-upc endpoint:", error);
      return res.status(500).json({ error: error.message || "Error al procesar la imagen" });
    }
  });

  app.post("/api/gemini/transform-studio-shot", async (req, res) => {
    try {
      const { base64Image } = req.body;
      if (!base64Image) {
        return res.status(400).json({ error: "Falta la imagen" });
      }

      if (!process.env.GEMINI_API_KEY) {
        console.error("GEMINI_API_KEY no está configurada en las variables de entorno del servidor.");
        return res.status(500).json({ error: "La API Key de Gemini no está configurada en el servidor. Por favor, asegúrese de agregarla en Settings > Secrets." });
      }

      const candidateModels = [
        ...(process.env.GEMINI_STUDIO_MODEL ? [process.env.GEMINI_STUDIO_MODEL] : []),
        'gemini-3.1-flash-image-preview',
        'gemini-3-pro-image-preview',
        'gemini-2.5-flash-image'
      ];
      const uniqueModels = Array.from(new Set(candidateModels));
      const cleanBase64 = base64Image.split(',')[1] || base64Image;

      let resultUrl: string | null = null;
      let lastError: any = null;

      for (const currentModel of uniqueModels) {
        try {
          const supports2K = currentModel.startsWith('gemini-3');
          resultUrl = await executeWithRetry(async () => {
            const client = getGeminiClient();
            const response = await client.models.generateContent({
              model: currentModel,
              config: {
                imageConfig: {
                  aspectRatio: '1:1',
                  ...(supports2K ? { imageSize: '2K' } : {}),
                },
              },
              contents: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: cleanBase64,
                    },
                  },
                  {
                    text: "Convert this photo into an Ultra HD 2K, razor-sharp professional e-commerce studio shot:\n1. Remove the background completely and replace with 100% pure, seamless solid white (hex #FFFFFF).\n2. Center the product cleanly, occupying approximately 80% to 85% of the frame (height or dominant dimension), leaving clean balanced margins.\n3. Apply professional, bright, neutral, high-definition studio lighting across the entire product, eliminating all harsh shadows, glare, human hands/fingers, and background clutter.\n4. REMOVE STORE PRICE STICKERS & BARCODE LABELS: Detect and completely remove any temporary retail price stickers, white or colored adhesive price tags (such as stickers showing prices like 9.99, store codes, SKU/UPC barcodes), and adhesive security labels stuck onto the product or its packaging. Seamlessly inpaint and fill the area underneath every removed sticker using the exact surrounding surface texture, fabric weave, knit pattern, color, shading, and material finish of the product so it looks 100% natural and untouched.\n5. STRICT COLOR ACCURACY & FABRIC TONE FIDELITY: Absolutely respect and preserve the exact color shades, undertones, hue, saturation, dye intensity, and color temperature of all fabrics and materials. Do NOT lighten, darken, wash out, warm up, cool down, shift, or artificially enhance any colors. Dark blues must remain exact navy/blue, blacks must remain true black without fading to gray, whites/creams must maintain their exact warm or cool balance, and vibrant shades (reds, greens, pastels, earth tones) must match the real physical fabric 100%.\n6. CRITICAL: PRESERVE EXACT 100% FIDELITY & FABRIC WEAVE. Do NOT alter, hallucinate, blur, smudge, or distort any permanent product branding, manufacturer logos, printed artwork on the item, fabric patterns, weave textures, knit structures, ribbing, embroidery, stitching, or material finishes. Every fiber, weave, permanent logo, pattern, and detail must remain razor-sharp and 100% identical to the original item in crisp 2K detail.\n7. Output ONLY the resulting high-resolution product image without any added external text, borders, or graphics.",
                  },
                ],
              },
            });

            const candidate = response.candidates?.[0];
            if (!candidate?.content?.parts) {
              throw new Error("No se pudo generar la imagen de estudio.");
            }

            for (const part of candidate.content.parts) {
              if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
              }
            }
            throw new Error("La IA no devolvió una imagen procesada.");
          }, 3, 1500);

          if (resultUrl) break;
        } catch (modelErr: any) {
          console.warn(`[transform-studio-shot] Modelo ${currentModel} falló:`, modelErr.message || modelErr);
          lastError = modelErr;
        }
      }

      if (!resultUrl) {
        let cleanMsg = lastError?.message || "No se pudo generar la foto de estudio con IA.";
        try {
          const parsed = JSON.parse(cleanMsg);
          if (parsed?.error?.message) cleanMsg = parsed.error.message;
        } catch {}
        return res.status(500).json({ error: cleanMsg });
      }

      return res.json({ studioImage: resultUrl });
    } catch (error: any) {
      console.error("Error in transform-studio-shot endpoint:", error);
      let cleanMsg = error.message || "Error al procesar la imagen";
      try {
        const parsed = JSON.parse(cleanMsg);
        if (parsed?.error?.message) cleanMsg = parsed.error.message;
      } catch {}
      return res.status(500).json({ error: cleanMsg });
    }
  });

  app.post("/api/gemini/process-audio", async (req, res) => {
    try {
      const { base64Audio, mimeType = 'audio/webm', base64Image, upcCode } = req.body;
      if (!base64Audio) {
        return res.status(400).json({ error: "Falta el archivo de audio" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY no está configurada en las variables de entorno del servidor." });
      }

      const candidateModels = [
        process.env.GEMINI_AUDIO_MODEL || 'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-flash-latest',
        'gemini-3.8-flash'
      ];
      const uniqueModels = Array.from(new Set(candidateModels));
      const cleanAudioBase64 = base64Audio.split(',')[1] || base64Audio;

      const parts: any[] = [
        {
          inlineData: {
            mimeType: mimeType,
            data: cleanAudioBase64,
          },
        },
      ];

      if (base64Image) {
        const cleanImgBase64 = base64Image.split(',')[1] || base64Image;
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: cleanImgBase64,
          },
        });
      }

      const upcContext = upcCode ? `Código UPC: ${upcCode}.\n` : '';

      parts.push({
        text: `Actúa como catalogador e-commerce ultra-rápido (<3s).
${upcContext}
FUENTES:
1. Audio del operador (MÁXIMA PRIORIDAD para detalles, color, material, talla y uso).
2. Foto del producto (para validar marca oficial y empaque si está presente).

REGLAS ESTRICTAS DE CATALOGACIÓN Y LONGITUD (Respétalas SIEMPRE):
1. "title": Título comercial conciso y directo con un MÁXIMO ABSOLUTO DE 60 CARACTERES (<= 60 caracteres).
2. "description": Descripción profesional para tienda web con los atributos esenciales y un MÁXIMO DE 500 CARACTERES (<= 500 caracteres).
   - REGLA DE ADJETIVOS: Usa un MÁXIMO DE 2 ADJETIVOS calificativos en toda la descripción. Prioriza datos objetivos y descriptivos (material, color, uso, dimensiones o especificaciones) sin adornos ni florituras excesivas.
3. "transcription": Transcribe fielmente lo dicho por el operador.

Responde ÚNICAMENTE un JSON válido con este formato:
{
  "transcription": "...",
  "title": "...",
  "description": "..."
}`
      });

      let result: any = null;
      let lastError: any = null;

      for (const currentModel of uniqueModels) {
        try {
          result = await executeWithRetry(async () => {
            const client = getGeminiClient();
            const response = await client.models.generateContent({
              model: currentModel,
              contents: {
                parts,
              },
              config: {
                responseMimeType: "application/json",
                maxOutputTokens: 500,
                temperature: 0.2
              }
            });

            const textOutput = response.text?.trim() || '';
            try {
              const parsed = JSON.parse(textOutput);
              let cleanTitle = (parsed.title || 'Producto Catalogado').trim();
              if (cleanTitle.length > 60) cleanTitle = cleanTitle.substring(0, 60).trim();

              let cleanDesc = (parsed.description || parsed.transcription || '').trim();
              if (cleanDesc.length > 500) cleanDesc = cleanDesc.substring(0, 500).trim();

              return {
                transcription: parsed.transcription || textOutput,
                title: cleanTitle,
                description: cleanDesc
              };
            } catch (parseErr) {
              let cleanTitle = 'Producto Catalogado';
              let cleanDesc = textOutput.trim();
              if (cleanDesc.length > 500) cleanDesc = cleanDesc.substring(0, 500).trim();
              return {
                transcription: textOutput,
                title: cleanTitle,
                description: cleanDesc
              };
            }
          }, 2, 800);

          if (result) break;
        } catch (modelErr: any) {
          console.warn(`[process-audio] Modelo ${currentModel} falló:`, modelErr.message || modelErr);
          lastError = modelErr;
        }
      }

      if (!result) {
        let cleanMsg = lastError?.message || "No se pudo procesar el audio con IA.";
        try {
          const parsed = JSON.parse(cleanMsg);
          if (parsed?.error?.message) cleanMsg = parsed.error.message;
        } catch {}
        if (/503|high demand|alta demanda|UNAVAILABLE/i.test(cleanMsg)) {
          cleanMsg = "Alta demanda momentánea en los servidores de IA de Google. Puedes reintentar o llenar la ficha manualmente.";
        }
        return res.status(503).json({ error: cleanMsg });
      }

      return res.json(result);
    } catch (error: any) {
      console.error("Error in process-audio endpoint:", error);
      let cleanMsg = error.message || "Error al procesar el audio con IA";
      try {
        const parsed = JSON.parse(cleanMsg);
        if (parsed?.error?.message) cleanMsg = parsed.error.message;
      } catch {}
      if (/503|high demand|alta demanda|UNAVAILABLE/i.test(cleanMsg)) {
        cleanMsg = "Alta demanda momentánea en los servidores de IA de Google. Puedes reintentar o llenar la ficha manualmente.";
      }
      return res.status(500).json({ error: cleanMsg });
    }
  });

  // Regenerar individualmente título o descripción
  app.post("/api/gemini/regenerate-field", async (req, res) => {
    try {
      const { field, transcription, currentTitle, currentDescription, base64Image, upcCode } = req.body;
      if (!field || (field !== 'title' && field !== 'description')) {
        return res.status(400).json({ error: "Campo a regenerar inválido (debe ser 'title' o 'description')." });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY no está configurada." });
      }

      const candidateModels = [
        process.env.GEMINI_AUDIO_MODEL || 'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-flash-latest',
        'gemini-3.8-flash'
      ];
      const uniqueModels = Array.from(new Set(candidateModels));

      const parts: any[] = [];
      if (base64Image) {
        const cleanImgBase64 = base64Image.split(',')[1] || base64Image;
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: cleanImgBase64,
          },
        });
      }

      const promptContext = `Actúa como catalogador e-commerce profesional para Stevens.
${upcCode ? `Código UPC: ${upcCode}.\n` : ''}
CONTEXTO DISPONIBLE:
- Transcripción de voz del operador: "${transcription || 'No disponible'}"
- Título actual: "${currentTitle || 'No especificado'}"
- Descripción actual: "${currentDescription || 'No especificada'}"

TAREA ESPECÍFICA:
${field === 'title' 
  ? `Genera un NUEVO título comercial atractivo, conciso y diferente para este producto.
REGLAS:
- MÁXIMO 60 CARACTERES (<= 60 caracteres).
- Debe incluir tipo de producto, marca/modelo o característica principal.
- Responde ÚNICAMENTE un JSON con: {"title": "..."}`
  : `Genera una NUEVA descripción comercial para tienda web con los atributos esenciales del producto.
REGLAS:
- MÁXIMO 500 CARACTERES (<= 500 caracteres).
- REGLA DE ADJETIVOS: Usa un MÁXIMO DE 2 ADJETIVOS calificativos en toda la descripción. Prioriza datos objetivos y descriptivos (material, color, uso, dimensiones o especificaciones) sin adornos ni florituras excesivas.
- Responde ÚNICAMENTE un JSON con: {"description": "..."}`
}`;

      parts.push({ text: promptContext });

      let result: any = null;
      let lastError: any = null;

      for (const currentModel of uniqueModels) {
        try {
          result = await executeWithRetry(async () => {
            const client = getGeminiClient();
            const response = await client.models.generateContent({
              model: currentModel,
              contents: { parts },
              config: {
                responseMimeType: "application/json",
                maxOutputTokens: 300,
                temperature: 0.4
              }
            });

            const textOutput = response.text?.trim() || '';
            const parsed = JSON.parse(textOutput);
            if (field === 'title') {
              let clean = (parsed.title || textOutput).trim();
              if (clean.length > 60) clean = clean.substring(0, 60).trim();
              return { title: clean };
            } else {
              let clean = (parsed.description || textOutput).trim();
              if (clean.length > 500) clean = clean.substring(0, 500).trim();
              return { description: clean };
            }
          }, 2, 800);

          if (result) break;
        } catch (modelErr: any) {
          console.warn(`[regenerate-field] Modelo ${currentModel} falló:`, modelErr.message || modelErr);
          lastError = modelErr;
        }
      }

      if (!result) {
        let cleanMsg = lastError?.message || "No se pudo regenerar el campo con IA.";
        return res.status(500).json({ error: cleanMsg });
      }

      return res.json(result);
    } catch (error: any) {
      console.error("Error in regenerate-field endpoint:", error);
      return res.status(500).json({ error: error.message || "Error al regenerar el campo" });
    }
  });

    // Mass Upload Published UPCs
  // Total de productos ya cubiertos: inventario cargado (published_upcs)
  // + fotos tomadas en la app (products) que todavia no estan en el inventario.
  app.get("/api/admin/upcs-count", async (_req, res) => {
    try {
      const supabase = getSupabaseAdmin();

      // 1. Inventario historico
      const { count: inventoryCount, error } = await supabase
        .from('published_upcs')
        .select('upc', { count: 'exact', head: true });

      if (error) {
        console.error("[upcs-count] Supabase error:", error);
        throw new Error(`${error.message}${error.hint ? ' — ' + error.hint : ''}`);
      }

      // 2. UPCs unicos fotografiados en la app (paginado para superar el limite de 1000 filas de Supabase)
      const PAGE_SIZE = 1000;
      const productRows: { upc: any }[] = [];
      let from = 0;
      while (true) {
        const { data: batch, error: errProducts } = await supabase
          .from('products')
          .select('upc')
          .order('id', { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (errProducts) throw errProducts;
        if (!batch || batch.length === 0) break;
        productRows.push(...batch);
        if (batch.length < PAGE_SIZE) break;
        from += batch.length;
      }

      const photoUpcs = Array.from(
        new Set(productRows.map(r => String(r.upc).trim()).filter(Boolean))
      );

      // 3. Cuantos de esos NO estan ya en el inventario (para no contarlos dos veces)
      let alreadyInInventory = 0;
      const chunkSize = 500;
      for (let i = 0; i < photoUpcs.length; i += chunkSize) {
        const chunk = photoUpcs.slice(i, i + chunkSize);
        const { count: dup, error: errDup } = await supabase
          .from('published_upcs')
          .select('upc', { count: 'exact', head: true })
          .in('upc', chunk);
        if (errDup) throw errDup;
        alreadyInInventory += dup ?? 0;
      }

      const inventory = inventoryCount ?? 0;
      const photosOnly = photoUpcs.length - alreadyInInventory;
      const total = inventory + photosOnly;

      console.log(
        `[upcs-count] inventario=${inventory} fotos_unicas=${photoUpcs.length} ` +
        `ya_en_inventario=${alreadyInInventory} total=${total}`
      );

      res.json({ count: total, inventory, photos: photoUpcs.length, photosOnly });
    } catch (error: any) {
      console.error("Error in upcs-count:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/admin/upload-upcs", async (req, res) => {
    try {
      const { upcs } = req.body;
      if (!Array.isArray(upcs) || upcs.length === 0) {
        return res.status(400).json({ error: "No se proporcionaron UPCs" });
      }
      
      // Eliminar duplicados EXACTOS dentro del mismo archivo para evitar el error de Postgres:
      // "ON CONFLICT DO UPDATE command cannot affect row a second time"
      const uniqueUpcs = Array.from(new Set(upcs.map(u => String(u).trim()).filter(u => u.length > 0)));

      const supabase = getSupabaseAdmin();
      const chunkSize = 1000;
      let totalInserted = 0;
      
      for (let i = 0; i < uniqueUpcs.length; i += chunkSize) {
        const chunk = uniqueUpcs.slice(i, i + chunkSize).map(upc => ({ upc }));
        if (chunk.length > 0) {
          const { error } = await supabase.from('published_upcs').upsert(chunk, { onConflict: 'upc', ignoreDuplicates: true });
          if (error) {
            console.error("Error upserting chunk", i, error);
            throw error;
          }
          totalInserted += chunk.length;
        }
      }
      
      const { count } = await supabase
        .from('published_upcs')
        .select('upc', { count: 'exact', head: true });

      res.json({ message: `${totalInserted} UPCs procesados correctamente`, count: count ?? null });
    } catch (error: any) {
      console.error("Error in upload-upcs:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
