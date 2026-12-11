# Stevens Studio AI · Catalogación de productos

App web para catalogar productos de tienda: se escanea el UPC, se toma la foto
del producto (foto de estudio automática con fondo blanco), se graba una nota de
voz y la IA genera título y descripción. Todo queda guardado en Supabase y el
panel de administración permite revisar, descargar (ZIP/CSV) y gestionar el
catálogo, los colaboradores y el inventario de UPCs publicados.

## Stack

- **Frontend:** React 19 + Vite + Tailwind 4 (`index.tsx`, `App.tsx`, `components/`, `services/`).
- **Backend local:** Express (`server.ts`).
- **Backend en producción:** función de Vercel (`api/index.ts`), con módulos compartidos en `api/_lib/`.
- **Datos:** Supabase (tablas `products` y `published_upcs`, bucket `product-photos`).
- **IA:** Gemini (lectura de UPC, foto de estudio, título y descripción).

## Correr en local

1. Requisitos: Node.js 22 o superior.
2. `npm install`
3. Copiar `.env.example` a `.env` y completar las claves de Gemini y Supabase.
4. `npm run dev` y abrir http://localhost:3000

## Compilar y desplegar

- `npm run build` genera el frontend y `dist/server.cjs`.
- `npm start` sirve la versión compilada con Express.
- Producción: Vercel despliega solo al hacer push a `main` (ver `vercel.json`).

## Base de datos

Los scripts `.sql` de la raíz se ejecutan a mano en el editor SQL de Supabase.
`setup_completo_base_de_datos.sql` crea la base inicial y los `migracion_*.sql`
añaden columnas posteriores (segunda y tercera foto, audio, borrado lógico).

## Bitácora

Los cambios y decisiones del proyecto se registran en `MEMORIA.md`.
