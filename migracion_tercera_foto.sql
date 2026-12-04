-- Migración para soportar hasta 3 fotos por producto en Supabase
-- Orden: Foto 1 (_1.jpg) principal, Foto 2 (_2.jpg) opcional y la foto con medidas siempre al final
-- (queda como _3.jpg si hay Foto 2, o como _2.jpg si no la hay).

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url_3 TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS file_path_3 TEXT;

COMMENT ON COLUMN public.products.image_url_3 IS 'URL pública de la tercera foto del producto (_3.jpg, opcional)';
COMMENT ON COLUMN public.products.file_path_3 IS 'Ruta de almacenamiento en Supabase Storage para la tercera foto';

-- Refresca la caché de esquema de la API para que reconozca las columnas nuevas
NOTIFY pgrst, 'reload schema';
