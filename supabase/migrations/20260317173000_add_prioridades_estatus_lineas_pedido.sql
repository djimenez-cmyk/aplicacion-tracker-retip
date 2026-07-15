-- ============================================================
-- CATALOGOS DE PRIORIDADES Y ESTATUS + COLUMNAS EN LINEAS_PEDIDO
-- ============================================================

-- 1. TYPES
DROP TYPE IF EXISTS public.linea_prioridad CASCADE;
CREATE TYPE public.linea_prioridad AS ENUM ('alta', 'media', 'baja');

DROP TYPE IF EXISTS public.linea_estatus CASCADE;
CREATE TYPE public.linea_estatus AS ENUM ('en_progreso', 'completado', 'cancelado', 'en_espera');

-- 2. CATALOG TABLES

-- Catalogo de Prioridades
CREATE TABLE IF NOT EXISTS public.cat_prioridades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    clave public.linea_prioridad NOT NULL UNIQUE,
    descripcion TEXT,
    color TEXT DEFAULT '#6b7280',
    orden INTEGER NOT NULL DEFAULT 0,
    estado BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Catalogo de Estatus
CREATE TABLE IF NOT EXISTS public.cat_estatus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    clave public.linea_estatus NOT NULL UNIQUE,
    descripcion TEXT,
    color TEXT DEFAULT '#6b7280',
    orden INTEGER NOT NULL DEFAULT 0,
    estado BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. ADD COLUMNS TO LINEAS_PEDIDO
ALTER TABLE public.lineas_pedido
ADD COLUMN IF NOT EXISTS prioridad public.linea_prioridad DEFAULT 'media'::public.linea_prioridad;

ALTER TABLE public.lineas_pedido
ADD COLUMN IF NOT EXISTS estatus public.linea_estatus DEFAULT 'en_progreso'::public.linea_estatus;

-- 4. INDEXES
CREATE INDEX IF NOT EXISTS idx_cat_prioridades_clave ON public.cat_prioridades(clave);
CREATE INDEX IF NOT EXISTS idx_cat_estatus_clave ON public.cat_estatus(clave);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_prioridad ON public.lineas_pedido(prioridad);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_estatus ON public.lineas_pedido(estatus);

-- 5. TRIGGER: auto-set estatus = 'en_progreso' on INSERT
CREATE OR REPLACE FUNCTION public.set_linea_estatus_en_progreso()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.estatus := 'en_progreso'::public.linea_estatus;
    RETURN NEW;
END;
$$;

-- 6. ENABLE RLS
ALTER TABLE public.cat_prioridades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cat_estatus ENABLE ROW LEVEL SECURITY;

-- 7. RLS POLICIES
DROP POLICY IF EXISTS "open_access_cat_prioridades" ON public.cat_prioridades;
CREATE POLICY "open_access_cat_prioridades" ON public.cat_prioridades FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_cat_estatus" ON public.cat_estatus;
CREATE POLICY "open_access_cat_estatus" ON public.cat_estatus FOR ALL TO public USING (true) WITH CHECK (true);

-- 8. TRIGGER ON LINEAS_PEDIDO
DROP TRIGGER IF EXISTS trg_set_linea_estatus ON public.lineas_pedido;
CREATE TRIGGER trg_set_linea_estatus
    BEFORE INSERT ON public.lineas_pedido
    FOR EACH ROW
    EXECUTE FUNCTION public.set_linea_estatus_en_progreso();

-- 9. CATALOG SEED DATA
INSERT INTO public.cat_prioridades (nombre, clave, descripcion, color, orden) VALUES
    ('Alta',  'alta',  'Pedido urgente, requiere atención inmediata', '#ef4444', 1),
    ('Media', 'media', 'Pedido con prioridad normal',                 '#f59e0b', 2),
    ('Baja',  'baja',  'Pedido sin urgencia',                         '#22c55e', 3)
ON CONFLICT (clave) DO NOTHING;

INSERT INTO public.cat_estatus (nombre, clave, descripcion, color, orden) VALUES
    ('En Progreso', 'en_progreso', 'Línea de pedido en proceso de atención', '#3b82f6', 1),
    ('En Espera',   'en_espera',  'Línea de pedido pendiente de iniciar',    '#f59e0b', 2),
    ('Completado',  'completado', 'Línea de pedido finalizada correctamente','#22c55e', 3),
    ('Cancelado',   'cancelado',  'Línea de pedido cancelada',               '#ef4444', 4)
ON CONFLICT (clave) DO NOTHING;
