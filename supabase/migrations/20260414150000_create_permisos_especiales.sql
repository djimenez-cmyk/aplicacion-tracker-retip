-- ============================================================
-- PERMISOS ESPECIALES MIGRATION
-- Table: cat_permisos_especiales
-- Links cat_usuarios with cat_procesos for special access control
-- ============================================================

-- 1. CORE TABLE
CREATE TABLE IF NOT EXISTS public.cat_permisos_especiales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES public.cat_usuarios(id) ON DELETE CASCADE,
    proceso_id UUID NOT NULL REFERENCES public.cat_procesos(id) ON DELETE CASCADE,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. INDEXES
CREATE INDEX IF NOT EXISTS idx_cat_permisos_especiales_usuario_id ON public.cat_permisos_especiales(usuario_id);
CREATE INDEX IF NOT EXISTS idx_cat_permisos_especiales_proceso_id ON public.cat_permisos_especiales(proceso_id);
CREATE INDEX IF NOT EXISTS idx_cat_permisos_especiales_activo ON public.cat_permisos_especiales(activo);

-- Unique constraint: one permission per user-process pair
CREATE UNIQUE INDEX IF NOT EXISTS idx_cat_permisos_especiales_unique_pair
    ON public.cat_permisos_especiales(usuario_id, proceso_id);

-- 3. ENABLE RLS
ALTER TABLE public.cat_permisos_especiales ENABLE ROW LEVEL SECURITY;

-- 4. RLS POLICIES
DROP POLICY IF EXISTS "permisos_especiales_open_access" ON public.cat_permisos_especiales;
CREATE POLICY "permisos_especiales_open_access"
    ON public.cat_permisos_especiales
    FOR ALL
    TO public
    USING (true)
    WITH CHECK (true);
