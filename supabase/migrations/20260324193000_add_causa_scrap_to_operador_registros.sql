-- ============================================================
-- ADD causa_scrap_id TO operador_registros
-- Links termino records to cat_causa_scrap when scrap > 0
-- ============================================================

ALTER TABLE public.operador_registros
ADD COLUMN IF NOT EXISTS causa_scrap_id UUID REFERENCES public.cat_causa_scrap(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_operador_registros_causa_scrap_id ON public.operador_registros(causa_scrap_id);
