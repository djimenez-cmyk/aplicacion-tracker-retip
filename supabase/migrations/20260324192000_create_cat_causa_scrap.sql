-- ============================================================
-- CATALOGO: cat_causa_scrap
-- Catálogo de causas de scrap para el módulo de operador
-- ============================================================

CREATE TABLE IF NOT EXISTS public.cat_causa_scrap (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clave TEXT NOT NULL UNIQUE,
    descripcion TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT true,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Index
CREATE INDEX IF NOT EXISTS idx_cat_causa_scrap_activo ON public.cat_causa_scrap(activo);
CREATE INDEX IF NOT EXISTS idx_cat_causa_scrap_orden ON public.cat_causa_scrap(orden);

-- Enable RLS
ALTER TABLE public.cat_causa_scrap ENABLE ROW LEVEL SECURITY;

-- RLS Policy (open access for catalog)
DROP POLICY IF EXISTS "open_access_cat_causa_scrap" ON public.cat_causa_scrap;
CREATE POLICY "open_access_cat_causa_scrap" ON public.cat_causa_scrap
    FOR ALL TO public USING (true) WITH CHECK (true);

-- Mock Data
DO $$
BEGIN
    INSERT INTO public.cat_causa_scrap (id, clave, descripcion, activo, orden) VALUES
        (gen_random_uuid(), 'dimension',     'Fuera de dimensión',         true, 1),
        (gen_random_uuid(), 'superficie',    'Defecto de superficie',       true, 2),
        (gen_random_uuid(), 'rotura',        'Rotura de herramienta',       true, 3),
        (gen_random_uuid(), 'desgaste',      'Desgaste excesivo',           true, 4),
        (gen_random_uuid(), 'mal_proceso',   'Error en proceso',            true, 5),
        (gen_random_uuid(), 'material',      'Defecto de material',         true, 6),
        (gen_random_uuid(), 'maquina',       'Falla de máquina',            true, 7),
        (gen_random_uuid(), 'otro',          'Otro',                        true, 8)
    ON CONFLICT (clave) DO NOTHING;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Mock data insertion failed: %', SQLERRM;
END $$;
