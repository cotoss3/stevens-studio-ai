/**
 * supabase.ts
 * -----------
 * Cliente único de Supabase para el navegador (auth, tabla products y Storage).
 * Las credenciales salen de VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (.env).
 */
import { createClient } from '@supabase/supabase-js';

// Lee las variables de entorno inyectadas por Vite (prefijo VITE_ obligatorio)
const VITE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const VITE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!VITE_URL || !VITE_ANON_KEY) {
  console.error(
    'ERROR: VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY no están definidas en el archivo .env. ' +
    'El cliente de Supabase no funcionará correctamente.'
  );
}

export const supabase = createClient(
  VITE_URL || 'https://placeholder.supabase.co',
  VITE_ANON_KEY || 'placeholder'
);
