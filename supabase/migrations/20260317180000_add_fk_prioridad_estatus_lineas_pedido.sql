-- ============================================================
-- FK COLUMNS: prioridad_id y estatus_id en lineas_pedido
-- Cambia trigger para iniciar en 'en_espera'
-- ============================================================

-- 1. Add FK columns to lineas_pedido
ALTER TABLE public.lineas_pedido
ADD COLUMN IF NOT EXISTS prioridad_id UUID REFERENCES public.cat_prioridades(id) ON DELETE SET NULL;

ALTER TABLE public.lineas_pedido
ADD COLUMN IF NOT EXISTS estatus_id UUID REFERENCES public.cat_estatus(id) ON DELETE SET NULL;

-- 2. Backfill prioridad_id from existing prioridad enum column
UPDATE public.lineas_pedido lp
SET prioridad_id = cp.id
FROM public.cat_prioridades cp
WHERE cp.clave::TEXT = lp.prioridad::TEXT
  AND lp.prioridad_id IS NULL;

-- 3. Backfill estatus_id from existing estatus enum column
UPDATE public.lineas_pedido lp
SET estatus_id = ce.id
FROM public.cat_estatus ce
WHERE ce.clave::TEXT = lp.estatus::TEXT
  AND lp.estatus_id IS NULL;

-- 4. Indexes for FK columns
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_prioridad_id ON public.lineas_pedido(prioridad_id);
CREATE INDEX IF NOT EXISTS idx_lineas_pedido_estatus_id ON public.lineas_pedido(estatus_id);

-- 5. Update trigger: auto-set estatus_id = 'en_espera' on INSERT
CREATE OR REPLACE FUNCTION public.set_linea_estatus_en_espera()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_estatus_id UUID;
BEGIN
    -- Set enum column
    NEW.estatus := 'en_espera'::public.linea_estatus;

    -- Set FK column
    SELECT id INTO v_estatus_id
    FROM public.cat_estatus
    WHERE clave = 'en_espera'
    LIMIT 1;

    IF v_estatus_id IS NOT NULL THEN
        NEW.estatus_id := v_estatus_id;
    END IF;

    RETURN NEW;
END;
$$;

-- 6. Replace old trigger with new one
DROP TRIGGER IF EXISTS trg_set_linea_estatus ON public.lineas_pedido;
CREATE TRIGGER trg_set_linea_estatus
    BEFORE INSERT ON public.lineas_pedido
    FOR EACH ROW
    EXECUTE FUNCTION public.set_linea_estatus_en_espera();
