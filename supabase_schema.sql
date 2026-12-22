-- Run this SQL in your Supabase SQL Editor to store Free GMAT Diagnostic Test leads
CREATE TABLE IF NOT EXISTS public.diagnostic_leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  total_scaled INTEGER NOT NULL,
  overall_percentile TEXT,
  quant_scaled INTEGER,
  quant_correct INTEGER,
  quant_total INTEGER,
  verbal_scaled INTEGER,
  verbal_correct INTEGER,
  verbal_total INTEGER,
  di_scaled INTEGER,
  di_correct INTEGER,
  di_total INTEGER,
  total_correct INTEGER,
  answered_count INTEGER,
  total_accuracy INTEGER,
  time_spent_seconds INTEGER
);

-- Enable Row Level Security (RLS) and allow anonymous inserts from the landing page
ALTER TABLE public.diagnostic_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous insert on diagnostic_leads" ON public.diagnostic_leads;
CREATE POLICY "Allow anonymous insert on diagnostic_leads"
  ON public.diagnostic_leads
  FOR INSERT
  TO anon
  WITH CHECK (true);
