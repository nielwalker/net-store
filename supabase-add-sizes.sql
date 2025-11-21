-- Add size support to products
-- Run this after the main supabase-setup.sql

-- Create product_sizes table to store sizes and stock per size
CREATE TABLE IF NOT EXISTS public.product_sizes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  size TEXT NOT NULL,
  stock INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(product_id, size)
);

-- Enable RLS for product_sizes
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for product_sizes
CREATE POLICY "Anyone can view product sizes" ON public.product_sizes
  FOR SELECT USING (true);

CREATE POLICY "Only admins can insert product sizes" ON public.product_sizes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can update product sizes" ON public.product_sizes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete product sizes" ON public.product_sizes
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Add unique constraint to prevent duplicate products (same name and category)
-- Note: This will fail if duplicates already exist, you may need to clean them first
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'products_name_category_unique'
  ) THEN
    ALTER TABLE public.products 
    ADD CONSTRAINT products_name_category_unique 
    UNIQUE (name, category);
  END IF;
END $$;

