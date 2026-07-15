-- Migration: Create lotes_registro table for lot registration
-- Timestamp: 20260313231511

-- 1. Types
DROP TYPE IF EXISTS public.lote_estado CASCADE;
CREATE TYPE public.lote_estado AS ENUM ('en_espera', 'en_proceso', 'terminado', 'rechazado');

DROP TYPE IF EXISTS public.lote_prioridad CASCADE;
CREATE TYPE public.lote_prioridad AS ENUM ('alta', 'media', 'baja');

-- 2. Core table
CREATE TABLE IF NOT EXISTS public.lotes_registro (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_lote TEXT NOT NULL UNIQUE,
    numero_parte TEXT NOT NULL,
    cliente TEXT NOT NULL,
    cantidad INTEGER NOT NULL DEFAULT 1,
    estado public.lote_estado NOT NULL DEFAULT 'en_espera'::public.lote_estado,
    ubicacion_actual TEXT,
    prioridad public.lote_prioridad,
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_lotes_registro_estado ON public.lotes_registro(estado);
CREATE INDEX IF NOT EXISTS idx_lotes_registro_prioridad ON public.lotes_registro(prioridad);
CREATE INDEX IF NOT EXISTS idx_lotes_registro_cliente ON public.lotes_registro(cliente);
CREATE INDEX IF NOT EXISTS idx_lotes_registro_numero_parte ON public.lotes_registro(numero_parte);

-- 4. Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_lotes_registro_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

-- 5. Enable RLS
ALTER TABLE public.lotes_registro ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies - open access (no auth required for this module)
DROP POLICY IF EXISTS "lotes_registro_open_access" ON public.lotes_registro;
CREATE POLICY "lotes_registro_open_access"
ON public.lotes_registro
FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 7. Trigger for updated_at
DROP TRIGGER IF EXISTS set_lotes_registro_updated_at ON public.lotes_registro;
CREATE TRIGGER set_lotes_registro_updated_at
    BEFORE UPDATE ON public.lotes_registro
    FOR EACH ROW
    EXECUTE FUNCTION public.update_lotes_registro_updated_at();

-- 8. Mock data
DO $$
BEGIN
    INSERT INTO public.lotes_registro (id_lote, numero_parte, cliente, cantidad, estado, ubicacion_actual, prioridad, observaciones)
    VALUES
        ('LT-2026-0001', 'END-8MM-4FL', 'Metalúrgica del Norte S.A.', 50, 'terminado'::public.lote_estado, 'Almacén', 'alta'::public.lote_prioridad, 'Cliente solicita acabado espejo en filos.'),
        ('LT-2026-0002', 'DRL-12MM-TW', 'Automotriz Bajío S.A. de C.V.', 120, 'en_proceso'::public.lote_estado, 'Honeado', 'media'::public.lote_prioridad, NULL),
        ('LT-2026-0003', 'TAP-M8-HSS', 'Aeroespacial Sonora S.A.', 200, 'terminado'::public.lote_estado, 'Almacén', 'baja'::public.lote_prioridad, NULL),
        ('LT-2026-0004', 'RMR-16MM-3FL', 'Metalúrgica del Norte S.A.', 30, 'en_proceso'::public.lote_estado, 'Pulido de Canales', 'alta'::public.lote_prioridad, 'Tolerancias aeroespaciales estrictas.'),
        ('LT-2026-0005', 'END-8MM-4FL', 'Metalúrgica del Norte S.A.', 75, 'rechazado'::public.lote_estado, 'Almacén', NULL, 'Rechazado en honeado por fuera de tolerancia.')
    ON CONFLICT (id_lote) DO NOTHING;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Mock data insertion failed: %', SQLERRM;
END $$;
