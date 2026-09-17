ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS size_chart_url text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS size_chart_url text;