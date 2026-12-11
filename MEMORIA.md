# Memoria del Proyecto: Stevens Studio AI

Este documento contiene la información histórica, de arquitectura y configuración de la aplicación Stevens Studio AI (UPC Snap & Save).

---

## Información de la Base de Datos

> [!IMPORTANT]
> **Alojamiento y Cuenta Principal**:
> - **Correo del Proyecto (Cuenta Supabase)**: `fcontreras@datakorex.com`
> - **Proyecto Supabase ID**: `wnuujseqnuouawacewgv`
> - **URL Supabase**: `https://wnuujseqnuouawacewgv.supabase.co`
> - **Storage Bucket**: `product-photos` (Público)

---

## Propósito General
La aplicación permite a los operadores de Stevens catalogar productos físicos de forma ágil siguiendo un flujo asistido por Inteligencia Artificial:
1. **Identificación (UPC)**: Escaneo del código de barras del producto a través de la cámara trasera y extracción de los dígitos por el modelo Gemini 3.5 Flash.
2. **Validación de Duplicados**: El código UPC extraído se valida contra la base de datos de Supabase. Si el producto ya fue catalogado, se bloquea la toma de fotografías para evitar duplicados.
3. **Fotografía de Estudio**: Captura de la foto del producto, procesada con Gemini Flash (`api/_lib/studioShot.ts`; respaldo: recorte local @imgly) con iluminación de estudio e-commerce limpia, fondo blanco puro (#FFFFFF), y **estricta preservación de textos, marcas, costuras y patrones del producto original sin alterarlos**.
4. **Optimización Visual**: Un algoritmo en el cliente detecta el producto, lo centra perfectamente y lo escala a formato cuadrado exacto de 1000x1000px, ocupando al menos el 80% (85% de su dimensión dominante) sobre fondo blanco puro (#FFFFFF).
5. **Audio y Ficha Técnica Inteligente (<10s)**: El operador graba una nota de voz corta. La IA (Gemini 3.5 Flash) **prioriza lo que dice el audio** y valida conjuntamente con la fotografía del producto, el UPC y su catálogo de internet para generar un título y descripción comercial exacta en menos de 10 segundos.
6. **Publicación**: La imagen final optimizada se almacena en Supabase Storage (bucket `product-photos`) con el nombre `{UPC}.jpg` y se registra en la tabla `products` junto con el título, descripción y transcripción de voz.

---

## Arquitectura y Tecnologías
* **Frontend**: React (v19), TypeScript, Tailwind CSS (v4) y Lucide Icons.
* **Backend**: Express en Node.js, actuando como proxy seguro para consultar las APIs de Gemini y Supabase, protegiendo las llaves privadas del servidor.
* **Base de Datos y Autenticación**: Supabase (PostgreSQL para almacenamiento, Supabase Auth para usuarios y Supabase Storage para fotos).

---

## Estructura de Base de Datos (Supabase)

### Tabla: `profiles`
Contiene los perfiles de los usuarios y sus roles autorizados:
* `id`: `uuid` (Primary Key, referencia a `auth.users.id` con borrado en cascada)
* `email`: `text` (no nulo)
* `name`: `text` (no nulo)
* `role`: `text` (restricciones de valor: `'admin'` o `'user'`)

### Tabla: `products`
Contiene los registros de los productos que han sido fotografiados con éxito:
* `id`: `bigint` (Identity, Primary Key)
* `upc`: `text` (Único, Indexado)
* `image_url`: `text` (URL de descarga pública o visualización)
* `file_path`: `text` (Ruta interna en el storage bucket para poder eliminarlo)
* `user_id`: `uuid` (Referencia a `auth.users.id` o nulo si es anónimo)
* `user_name`: `text` (Nombre de quien tomó la foto)
* `created_at`: `timestamptz` (Por defecto `now()`)

### Storage Bucket
* `product-photos` (Público): Almacena las imágenes optimizadas en formato JPG de alta resolución.

### Tabla: `published_upcs`
Inventario histórico de códigos que ya están publicados en el sitio web. Se
carga masivamente por CSV/TXT desde el panel de administración y sirve para
impedir que los operadores fotografíen productos ya publicados.
* `upc`: `text` (Único, clave de conflicto en los `upsert`)

---

## Reglas de negocio importantes

### Bloqueo de duplicados
El endpoint `GET /api/products/validate/:upc` bloquea la captura si el UPC
aparece en **cualquiera** de las dos tablas: `products` (fotografiado en la app)
o `published_upcs` (inventario cargado por CSV).

### Borrado suave de fotos
Al eliminar una foto del catálogo **no** se borra la fila de `products`: se marca
la columna `deleted_at`. La imagen sí se elimina del storage.

Motivos:
- El historial de reportes por colaborador se conserva (los reportes cuentan
  todas las filas, incluidas las marcadas como borradas).
- El UPC sigue registrado, así que no se puede volver a fotografiar.

Como respaldo, al borrar también se inserta el UPC en `published_upcs`.

Requiere la columna `deleted_at` en `products` — ver `migracion_deleted_at.sql`.
Si la columna no existiera, el servidor cae a un borrado definitivo y lo avisa
por consola.

### Total de productos publicados
`GET /api/admin/upcs-count` devuelve el total mostrado en el módulo de
Inventario: `published_upcs` + los UPCs únicos de `products` que no estén ya en
`published_upcs` (sin contar dos veces). Responde `{ count, inventory, photos,
photosOnly }`.

---

## Bitácora de cambios — 27/08/2026 (sesión con Claude)

Continuación del trabajo iniciado con Antigravity/Gemini.

### Codificación de textos
* Se corrigió el *mojibake* acumulado en `App.tsx` y `server.ts` (texto UTF-8
  releído como Latin-1/cp1252 en varias capas: `LÃƒÂƒÃ‚ÂMITE`, `contraseÃ¯Â¿Â½a`).
  Se reconstruyeron a mano los caracteres ya perdidos (`�`).
* Se corrigió un reemplazo masivo mal hecho que había cambiado `an` → `aún`
  **dentro de las palabras**: 23 casos, entre ellos `onChaúnge` en todos los
  checkboxes. Ese era el motivo de que "Seleccionar Todo" no funcionara.
* `index.html`: se agregó `viewport-fit=cover` al meta viewport.

### Catálogo de fotos
* **Descarga en ZIP**: nuevo `services/zipUtils.ts`, generador de ZIP propio sin
  dependencias (método *store*, con CRC32 y nombres UTF-8). Dos botones:
  "ZIP Todas" (todas las fotos del filtro actual) y "ZIP Selección". Reemplaza
  la descarga foto por foto, que el navegador bloqueaba a partir de ~10 archivos.
* **Vista previa en modal**: el botón "Ver" ya no abre otra pestaña. Abre un
  popup con navegación ← →, cierre con Esc o clic afuera, y botones de descarga
  individual y abrir original.
* **Tamaños de grilla**: S/M/L se corrieron un escalón hacia abajo
  (L: 3 columnas, M: 6, S: 8 en escritorio).

### Interfaz móvil
* El sidebar pasa a `hidden md:flex`. En móvil aparece una **barra inferior de
  pestañas** fija, estilo app nativa, con las 5 secciones y respeto por el
  `safe-area-inset-bottom`.
* Los accesos a Modo Escáner y Cerrar Sesión se movieron a la barra superior en
  móvil. Paddings y tipografías responsive en todas las secciones.
* Se eliminó el banner rojo de DEBUG de la pantalla del operador.

### Inventario de UPCs
* Nuevo endpoint `GET /api/admin/upcs-count` y tarjeta con el **total de
  productos publicados**, siempre visible (también en la barra superior fija
  mientras se navega la sección). Se actualiza al entrar, al guardar una foto
  nueva y al borrar fotos.
* El módulo se hizo responsive (carga de CSV y botón de subida en móvil).

### Backend
* `package.json`: el script `dev` pasó a `tsx watch` — antes el servidor no
  recargaba los cambios de `server.ts` y las rutas nuevas parecían no existir.
* `validate/:upc`: se cambió `maybeSingle()` por `limit(1)`. Con el borrado
  suave un mismo UPC puede tener más de una fila y `maybeSingle()` habría
  lanzado error.
* Los endpoints de borrado (individual y masivo) ahora hacen borrado suave y
  conservan el UPC en `published_upcs`.

### Pendientes / notas
* La migración `migracion_deleted_at.sql` ya fue aplicada en Supabase
  (27/08/2026).
* El proyecto de Supabase actual es `wnuujseqnuouawacewgv` registrado bajo la cuenta / correo `fcontreras@datakorex.com`.
* Respaldos de los archivos previos a la corrección de codificación en
  `_backup_utf8/`.

---

## Bitácora de cambios — 12/10/2026

### Descarga de ZIP con Metadatos (UPC, Título y Descripción)
* **API (`/api/admin/products`)**: Actualizados [server.ts](file:///c:/Users/fcontreras/Desktop/Vitales%20de%20Stevens/Foto%20Tienda/server.ts) y [api/index.ts](file:///c:/Users/fcontreras/Desktop/Vitales%20de%20Stevens/Foto%20Tienda/api/index.ts) para mapear y devolver las columnas `title`, `description` y `transcription` guardadas en Supabase.
* **Empaquetado de ZIP**:
  - **`productos.csv`**: Tabla consolidada en formato CSV con BOM UTF-8 (`\uFEFF`) para compatibilidad directa e inmediata con Microsoft Excel y hojas de cálculo (columnas: *UPC, Título, Descripción, Archivo Foto, Usuario, Fecha*).
  - **`productos.txt`**: Catálogo consolidado formateado y legible para lectura rápida o bloc de notas.
  - **`productos.json`**: Estructura JSON con el array completo de productos descargados.
  - **Archivos individuales `{UPC}.txt`**: Cada foto va acompañada de su propio archivo de texto con su UPC, título y descripción.
* **Interfaz de Administración**:
  - En las tarjetas del catálogo se muestra el título y un extracto de la descripción.
  - En la vista previa modal ("Ver") se añadieron el título y la descripción completa para lectura y copia ágil.

### Resiliencia ante Errores 503 (Alta Demanda en Gemini)
* **Reintentos automáticos**: `executeWithRetry` ahora captura errores transitorios `503` (*UNAVAILABLE / high demand*), `502`, `504` y `429` reintentando automáticamente con backoff exponencial.
* **Cascada de modelos de respaldo**: En `/api/gemini/process-audio` y `/api/gemini/extract-upc`, si el modelo primario (`gemini-3.5-flash`) experimenta saturación momentánea, el servidor conmuta de inmediato a modelos alternativos (`gemini-2.5-flash` o `gemini-3.8-flash`) evitando bloquear al operador.
* **UI**: Se agregó el botón interactivo **"Reintentar con IA"** en caso de fallos y **"Reanalizar"** para reprocesar el audio capturado con un solo clic.

---

## Bitácora de cambios — 13/10/2026

### Resiliencia en Foto de Estudio (Paso 2) ante saturación 503
* **Cascada de modelos para fotos (`/api/gemini/transform-studio-shot`)**: Actualizado en `server.ts` y `api/index.ts`. Si el modelo primario `gemini-3.1-flash-lite-image` entra en saturación de demanda, el servidor conmuta automáticamente a `gemini-2.5-flash-image` con reintentos exponenciales.
* **Depuración de errores para el usuario**: Se limpiaron las respuestas de error en el backend y `geminiService.ts` para extraer el mensaje legible en lugar de volcar el JSON técnico (`{"error":{"code":503...}}`).
* **Botones de contingencia en Paso 2**:
  - **"Reintentar Estudio IA"**: Reintenta procesar la foto tomada sin tener que volver a enfocar ni disparar la cámara.
  - **"Usar Foto Directa"**: Permite continuar inmediatamente optimizando, centrando y ajustando la foto capturada en canvas blanco cuadrado de 1000x1000px, asegurando que el operador nunca quede bloqueado si los servidores de Google sufren caídas globales.

---

## Bitácora de cambios — 04/12/2026

### Foto con medidas (ancho y alto) y tercera foto
* **Nuevo panel en el paso de fotos** (`components/MeasurementPanel.tsx`): el operador escribe ancho y alto en cm y crea una copia de la Foto 1 con dos flechas de medida (ancho debajo del producto, alto a su costado derecho). Acepta decimales con coma o punto.
* **Dibujo en canvas, sin IA** (`services/measurementOverlay.ts`): las medidas salen exactas. Las flechas **nunca caen sobre el producto**: el recuadro detectado se agranda con margen de seguridad y, antes de dibujar, se comprueba que las franjas de las flechas sigan en blanco; si no, se separan más. Las puntas tocan los bordes reales del producto.
* **Orden de fotos** (`services/photoSlots.ts`): la foto con medidas va **siempre al final**. Con Foto 2 queda como `_3.jpg`; sin Foto 2 queda como `_2.jpg`. La numeración nunca deja huecos.
* Si el operador vuelve a tomar la Foto 1, la foto con medidas se descarta (dependía de la foto anterior).
* **Base de datos**: nueva `migracion_tercera_foto.sql` (columnas `image_url_3` y `file_path_3`). **Debe ejecutarse en Supabase antes de publicar**; si falta, la app guarda igual pero sin la foto 3 y lo avisa por consola.
* **Backend** (`server.ts` y `api/index.ts`): el listado devuelve `imageUrl3`/`fileId3`. Corregido de raíz: al borrar un producto ahora también se borran del storage las fotos 2 y 3 (antes solo se borraba la 1 y las demás quedaban huérfanas).
* **Interfaz**: confirmación final, grabador de audio, catálogo, visor y descargas (ZIP individual, ZIP masivo y CSV con columna "Archivo Foto 3") soportan hasta 3 fotos.
* `imageProcessor.ts`: la detección del recuadro del producto se extrajo a `detectProductBounds` y la comparten el centrado de la Foto 1 y la foto con medidas (sin código duplicado).

### Pendientes / notas
* Ejecutar `migracion_tercera_foto.sql` en Supabase (proyecto `wnuujseqnuouawacewgv`) antes de publicar.
* Producción: Vercel `stevens-studio-ai` se despliega solo al hacer push a `main` en `cotoss3/stevens-studio-ai`.
* `server.ts` y `api/index.ts` siguen duplicando la lógica de los endpoints (la foto de estudio ya está unificada en `api/_lib/studioShot.ts`); conviene unificar el resto igual.

### Ajuste: ver y descargar la foto con medidas (04/12/2026)
* El panel de medidas ahora muestra la foto en grande (clic para ampliar) con botones **Ver**, **Descargar** y **Quitar**, e indica el nombre con el que se guardará (`UPC_2.jpg` o `UPC_3.jpg`).
* El visor a pantalla completa (`FullscreenPhotoModal`) tiene botón **Descargar** para cualquier foto (usa fetch + blob, funciona también con URLs de Supabase).
* La foto con medidas aparece como miniatura junto a las otras fotos del paso de fotos y en la confirmación final.

### Foto de estudio: Gemini Flash primero, tiempos auditables (11/12/2026)
* **Causa de las fotos feas**: desde el 09/12 el paso de estudio usaba primero el recorte local (`@imgly/background-removal`), que solo quita el fondo (no corrige luz, ni quita manos o stickers, deja bordes dentados). Gemini solo corría si ese recorte fallaba.
* **Flujo nuevo** (`App.tsx` → `handleCaptureProduct`): la foto se reduce a 2048 px (`downscaleForUpload`) → Gemini → si falla o se pasa del tiempo, recorte local como respaldo → centrado a **1000x1000** (`PRODUCT_PHOTO_SIZE`, también usado por la foto con medidas).
* **Módulo único** `api/_lib/studioShot.ts`: prompt, modelos, tiempos y handler Express; lo usan `server.ts` y `api/index.ts` (ya no duplican este endpoint). Se importa con extensión `.js` porque el paquete es ESM en Vercel.
* **Modelos (solo Flash)**: `gemini-3.1-flash-image` (estable, 1K) y respaldo `gemini-3.1-flash-lite-image`. Se quitaron `-preview`, Pro y 2.5. Prompt nuevo corto y sin contradicciones; el centrado lo hace el cliente.
* **Tiempo**: presupuesto total de 30 s con corte por AbortSignal; máximo 2 intentos por modelo solo ante 429/503.
* **Auditoría**: cada intento queda en los logs de Vercel como `[studio-shot] OK|FALLO model=… attempt=… ms=… inputKB=…`; la respuesta trae `model` y `elapsedMs` y el navegador lo imprime como `[foto-estudio]`.
* **Variables opcionales**: `GEMINI_STUDIO_MODEL` (modelo que se prueba primero), `GEMINI_STUDIO_IMAGE_SIZE` (1K por defecto), `STUDIO_TIME_BUDGET_MS` (30000 por defecto).
* `imageProcessor.ts`: `detectProductBounds` ignora esquinas transparentes (los productos negros se tomaban como fondo) y la nitidez ya no se aplica en el borde (evita halos).

## Bitácora de cambios — 11/12/2026 (división de App.tsx)

### Limpieza
* Borrados sobrantes sin uso: `scratch_app.txt`, `app_tail.txt`, `replacement_content.txt`, `_backup_utf8/`, `services/appwrite.ts` (vacío) y `services/driveService.ts` (Google Drive, nadie lo importaba).
* `index.html`: fuera el script de Google Sign-In (solo lo usaba driveService) y el `importmap` a esm.sh heredado de AI Studio (Vite ya empaqueta React y lucide). `lang="es"`.
* `README.md` reescrito en español (correr, compilar, desplegar, base de datos).

### Nueva estructura del frontend
`App.tsx` pasó de 4.043 líneas a ~55: solo elige pantalla (login, escáner o panel). Ningún archivo nuevo supera 250 líneas y todos tienen encabezado descriptivo.
* `constants.ts`: versión visible (`APP_VERSION`), bucket, tamaños de página y lotes, límites de la ficha.
* `types.ts`: tipos de sesión, flujo de captura y panel (sin `any`). `AppStep` quedó solo con los 4 pasos del operador; login/panel ahora son `AppView`.
* `utils/`: funciones puras (`upcText`, `pagination`, `imageCompression`, `dataUrl`, `download`, `errors`, `processingStages`).
* `services/`: `apiClient` (único `fetch` a `/api/*`, detecta respuestas que no son JSON), `authService`, `productService` (validar UPC, guardar con respaldo por migraciones faltantes, catálogo, borrado masivo), `productExport` (descargas JPG/ZIP con productos.csv/txt), `adminUsersService`, `reportsService`, `upcInventoryService`.
* `hooks/`: `useSession` (sesión + URL /dashboard), `useCaptureFlow` (producto en curso), `useUpcScan`, `useProductPhotoCapture`, `useProcessingTimer`, `useFullscreenPhoto`, `useAdminStatus`, `usePublishedCount`, `useReports`, `useAdminUsers`, `useAdminCatalog`, `usePhotoPreview`, `useUpcUpload`.
* `components/admin/` (panel por secciones), `components/capture/` (pasos del operador y modales), `components/layout/` (encabezado y marco), `components/auth/LoginScreen.tsx`.

### Errores corregidos de raíz durante la división
* Reportes: el filtro de fechas recargaba con un `setTimeout` que usaba el rango anterior; ahora recarga al cambiar el rango.
* Panel admin: los avisos de éxito (usuario creado/editado, fotos eliminadas) se borraban al instante porque la recarga limpiaba el mensaje.
* "Volver a tomar" la Foto 1 desde pantalla completa no descartaba la foto con medidas.
* Al cerrar sesión quedaba en memoria el producto a medio catalogar del usuario anterior; ahora se descarta y la URL vuelve a `/`.
* Textos fijos desactualizados: insignia "2000 × 2000 px" (ahora usa `PRODUCT_PHOTO_SIZE`), versión distinta en encabezado y Configuración (ahora `APP_VERSION`), motor de IA "Gemini 2.5", destino "Supabase Catalog (Jorge)", nombre del admin invisible en Configuración.
* Carga masiva de UPCs: ya no lee el DOM por id; el archivo y el texto son estado controlado.
* El visor a pantalla completa del operador se monta con portal (la tarjeta usa `backdrop-filter`, que recorta modales fixed).
* Código muerto eliminado: borrado individual de producto sin botón, `copyOrigin`, visor de pantalla completa del panel que nunca se abría, `updateSupabaseConfig` vacío.

### Pendientes / notas
* El endpoint `/api/admin/delete-product` ya no lo usa el frontend (solo el borrado masivo); se puede quitar al unificar `server.ts` y `api/index.ts`.
* `components/AudioRecorder.tsx` (≈700 líneas) es el siguiente candidato a dividir.
