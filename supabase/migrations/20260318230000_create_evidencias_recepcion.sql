-- Migration: Create storage bucket and evidencias_recepcion table
-- Timestamp: 20260318230000

-- 1. Create storage bucket for photo evidence
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'evidencias-recepcion',
    'evidencias-recepcion',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage RLS policies
DROP POLICY IF EXISTS "authenticated_upload_evidencias" ON storage.objects;
CREATE POLICY "authenticated_upload_evidencias"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'evidencias-recepcion');

DROP POLICY IF EXISTS "authenticated_read_evidencias" ON storage.objects;
CREATE POLICY "authenticated_read_evidencias"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'evidencias-recepcion');

DROP POLICY IF EXISTS "authenticated_delete_evidencias" ON storage.objects;
CREATE POLICY "authenticated_delete_evidencias"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'evidencias-recepcion');

-- 3. Create evidencias_recepcion table
CREATE TABLE IF NOT EXISTS public.evidencias_recepcion (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id UUID NOT NULL REFERENCES public.documentos_cliente(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    nombre_archivo TEXT NOT NULL,
    tamanio_kb NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Index for fast lookup by documento_id
CREATE INDEX IF NOT EXISTS idx_evidencias_recepcion_documento_id
    ON public.evidencias_recepcion(documento_id);

-- 5. Enable RLS
ALTER TABLE public.evidencias_recepcion ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies
DROP POLICY IF EXISTS "authenticated_manage_evidencias_recepcion" ON public.evidencias_recepcion;
CREATE POLICY "authenticated_manage_evidencias_recepcion"
ON public.evidencias_recepcion
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
