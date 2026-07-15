-- ============================================================
-- Add user_id column to operador_registros
-- ============================================================

ALTER TABLE public.operador_registros
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Index for user_id lookups
CREATE INDEX IF NOT EXISTS idx_operador_registros_user_id ON public.operador_registros(user_id);
