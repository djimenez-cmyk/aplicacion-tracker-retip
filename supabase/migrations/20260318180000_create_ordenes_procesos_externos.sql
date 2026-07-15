-- ============================================================
-- ORDENES PROCESOS EXTERNOS
-- Tables: ordenes_externas, ordenes_externas_lotes
-- ============================================================

-- 1. TABLE: ordenes_externas
CREATE TABLE IF NOT EXISTS public.ordenes_externas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_orden TEXT NOT NULL UNIQUE,
    proceso_id UUID REFERENCES public.cat_procesos(id) ON DELETE SET NULL,
    estado TEXT NOT NULL DEFAULT 'abierta',
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABLE: ordenes_externas_lotes (lotes incluidos en la orden)
CREATE TABLE IF NOT EXISTS public.ordenes_externas_lotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    orden_id UUID NOT NULL REFERENCES public.ordenes_externas(id) ON DELETE CASCADE,
    lote_id TEXT NOT NULL,
    linea_pedido_id UUID REFERENCES public.lineas_pedido(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS idx_ordenes_externas_proceso_id ON public.ordenes_externas(proceso_id);
CREATE INDEX IF NOT EXISTS idx_ordenes_externas_estado ON public.ordenes_externas(estado);
CREATE INDEX IF NOT EXISTS idx_ordenes_externas_lotes_orden_id ON public.ordenes_externas_lotes(orden_id);
CREATE INDEX IF NOT EXISTS idx_ordenes_externas_lotes_lote_id ON public.ordenes_externas_lotes(lote_id);

-- 4. ENABLE RLS
ALTER TABLE public.ordenes_externas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ordenes_externas_lotes ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES
DROP POLICY IF EXISTS "open_access_ordenes_externas" ON public.ordenes_externas;
CREATE POLICY "open_access_ordenes_externas"
ON public.ordenes_externas FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_ordenes_externas_lotes" ON public.ordenes_externas_lotes;
CREATE POLICY "open_access_ordenes_externas_lotes"
ON public.ordenes_externas_lotes FOR ALL TO public USING (true) WITH CHECK (true);
