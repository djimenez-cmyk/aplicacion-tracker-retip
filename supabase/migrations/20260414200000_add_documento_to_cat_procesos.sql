-- Add 'documento' boolean column to cat_procesos
ALTER TABLE public.cat_procesos
  ADD COLUMN IF NOT EXISTS documento boolean NOT NULL DEFAULT false;
