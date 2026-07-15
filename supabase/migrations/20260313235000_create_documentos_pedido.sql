-- ============================================================
-- DOCUMENTOS CLIENTE Y LINEAS DE PEDIDO MIGRATION
-- Tables: documentos_cliente, lineas_pedido
-- ============================================================

-- 1. TYPES
DROP TYPE IF EXISTS public.doc_estado CASCADE;
CREATE TYPE public.doc_estado AS ENUM ('borrador', 'completado', 'cancelado');

-- 2. CORE TABLES

-- Documentos cliente (ODC)
CREATE TABLE IF NOT EXISTS public.documentos_cliente (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id TEXT NOT NULL UNIQUE,
    cliente_id UUID REFERENCES public.cat_clientes(id) ON DELETE SET NULL,
    fecha_recepcion DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_compromiso DATE NOT NULL,
    observaciones TEXT,
    estado public.doc_estado NOT NULL DEFAULT 'borrador'::public.doc_estado,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Lineas de pedido
CREATE TABLE IF NOT EXISTS public.lineas_pedido (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id UUID NOT NULL REFERENCES public.documentos_cliente(id) ON DELETE CASCADE,
    herramienta_id UUID REFERENCES public.cat_herramientas(id) ON DELETE SET NULL,
    numero_parte TEXT NOT NULL,
    herramienta TEXT NOT NULL,
    descripcion TEXT,
    cantidad INTEGER NOT NULL DEFAULT 1,
    orden INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS idx_documentos_cliente_cliente_id ON public.documentos_cliente(cliente_id);
CREATE INDEX IF NOT EXISTS idx_documentos_cliente_estado ON public.documentos_cliente(estado);
CREATE INDEX IF NOT EXISTS idx_documentos_cliente_fecha_recepcion ON public.documentos_cliente(fecha_recepcion);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_documento_id ON public.lineas_pedido(documento_id);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_herramienta_id ON public.lineas_pedido(herramienta_id);

-- 4. ENABLE RLS
ALTER TABLE public.documentos_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lineas_pedido ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES (open access)
DROP POLICY IF EXISTS "open_access_documentos_cliente" ON public.documentos_cliente;
CREATE POLICY "open_access_documentos_cliente" ON public.documentos_cliente FOR ALL TO public USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "open_access_lineas_pedido" ON public.lineas_pedido;
CREATE POLICY "open_access_lineas_pedido" ON public.lineas_pedido FOR ALL TO public USING (true) WITH CHECK (true);
