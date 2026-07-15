-- ============================================================
-- ADD lote_id COLUMN TO lineas_pedido
-- Auto-generates format: LOTE-(year)-0001 (incremental per year)
-- ============================================================

-- 1. Add lote_id column to lineas_pedido (nullable first, then we fill it)
ALTER TABLE public.lineas_pedido
ADD COLUMN IF NOT EXISTS lote_id TEXT;

-- 2. Create sequence table to track per-year counters
CREATE TABLE IF NOT EXISTS public.lote_id_sequence (
    year INTEGER NOT NULL,
    last_seq INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (year)
);

-- Enable RLS on sequence table
ALTER TABLE public.lote_id_sequence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "open_access_lote_id_sequence" ON public.lote_id_sequence;
CREATE POLICY "open_access_lote_id_sequence"
ON public.lote_id_sequence
FOR ALL TO public
USING (true)
WITH CHECK (true);

-- 3. Function to generate the next lote_id
CREATE OR REPLACE FUNCTION public.generate_lote_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    current_year INTEGER;
    next_seq INTEGER;
    new_lote_id TEXT;
BEGIN
    -- Only generate if lote_id is not already set
    IF NEW.lote_id IS NOT NULL AND NEW.lote_id != '' THEN
        RETURN NEW;
    END IF;

    current_year := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;

    -- Upsert the sequence row and increment atomically
    INSERT INTO public.lote_id_sequence (year, last_seq)
    VALUES (current_year, 1)
    ON CONFLICT (year) DO UPDATE
        SET last_seq = public.lote_id_sequence.last_seq + 1
    RETURNING last_seq INTO next_seq;

    new_lote_id := 'LOTE-' || current_year::TEXT || '-' || LPAD(next_seq::TEXT, 4, '0');
    NEW.lote_id := new_lote_id;

    RETURN NEW;
END;
$$;

-- 4. Create trigger on lineas_pedido
DROP TRIGGER IF EXISTS trg_generate_lote_id ON public.lineas_pedido;
CREATE TRIGGER trg_generate_lote_id
    BEFORE INSERT ON public.lineas_pedido
    FOR EACH ROW
    EXECUTE FUNCTION public.generate_lote_id();

-- 5. Backfill existing rows that have no lote_id
DO $$
DECLARE
    rec RECORD;
    current_year INTEGER;
    next_seq INTEGER;
    new_lote_id TEXT;
BEGIN
    current_year := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;

    FOR rec IN
        SELECT id FROM public.lineas_pedido
        WHERE lote_id IS NULL OR lote_id = ''
        ORDER BY created_at ASC, id ASC
    LOOP
        INSERT INTO public.lote_id_sequence (year, last_seq)
        VALUES (current_year, 1)
        ON CONFLICT (year) DO UPDATE
            SET last_seq = public.lote_id_sequence.last_seq + 1
        RETURNING last_seq INTO next_seq;

        new_lote_id := 'LOTE-' || current_year::TEXT || '-' || LPAD(next_seq::TEXT, 4, '0');

        UPDATE public.lineas_pedido
        SET lote_id = new_lote_id
        WHERE id = rec.id;
    END LOOP;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Backfill lote_id failed: %', SQLERRM;
END $$;

-- 6. Add unique index on lote_id
CREATE UNIQUE INDEX IF NOT EXISTS idx_lineas_pedido_lote_id ON public.lineas_pedido(lote_id);
