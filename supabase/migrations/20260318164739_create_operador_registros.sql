-- ============================================================
-- OPERADOR REGISTROS: Track operator process start/complete/scrap
-- ============================================================

-- 1. TYPES
DROP TYPE IF EXISTS public.operador_accion CASCADE;
CREATE TYPE public.operador_accion AS ENUM ('inicio', 'termino', 'scrap');

-- 2. TABLE
CREATE TABLE IF NOT EXISTS public.operador_registros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    linea_pedido_id UUID REFERENCES public.lineas_pedido(id) ON DELETE SET NULL,
    lote_id TEXT NOT NULL,
    proceso_id UUID REFERENCES public.cat_procesos(id) ON DELETE SET NULL,
    accion public.operador_accion NOT NULL,
    piezas_buenas INTEGER,
    piezas_scrap INTEGER DEFAULT 0,
    razon_scrap TEXT,
    comentarios TEXT,
    duracion_segundos INTEGER,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS idx_operador_registros_lote_id ON public.operador_registros(lote_id);
CREATE INDEX IF NOT EXISTS idx_operador_registros_linea_pedido_id ON public.operador_registros(linea_pedido_id);
CREATE INDEX IF NOT EXISTS idx_operador_registros_accion ON public.operador_registros(accion);
CREATE INDEX IF NOT EXISTS idx_operador_registros_created_at ON public.operador_registros(created_at);

-- 4. ENABLE RLS
ALTER TABLE public.operador_registros ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICY
DROP POLICY IF EXISTS "open_access_operador_registros" ON public.operador_registros;
CREATE POLICY "open_access_operador_registros"
ON public.operador_registros
FOR ALL
TO public
USING (true)
WITH CHECK (true);
