-- Creare tabel site_analyses pentru stocarea analizelor SEO complete
-- Incluzând toate coloanele necesare pentru External Insights și date complete

-- Ștergere tabel existent (dacă există)
DROP TABLE IF EXISTS site_analyses;

-- Creare tabel nou cu structură completă
CREATE TABLE site_analyses (
  -- ID unic pentru fiecare analiză
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- URL-uri
  url TEXT NOT NULL,
  final_url TEXT NOT NULL,
  
  -- Metadate site
  title TEXT,
  description TEXT,
  keywords TEXT,
  canonical TEXT,
  
  -- Date tehniche
  robots_txt_exists BOOLEAN DEFAULT FALSE,
  has_canonical BOOLEAN DEFAULT FALSE,
  json_ld_present BOOLEAN DEFAULT FALSE,
  json_ld_count INTEGER DEFAULT 0,
  
  -- Structură conținut (headings)
  h1_count INTEGER DEFAULT 0,
  h2_count INTEGER DEFAULT 0,
  h3_count INTEGER DEFAULT 0,
  content_excerpt TEXT,
  
  -- Imagini și accesibilitate
  total_images INTEGER DEFAULT 0,
  images_with_alt INTEGER DEFAULT 0,
  images_missing_alt INTEGER DEFAULT 0,
  alt_texts TEXT,
  
  -- Scoruri SEO principale
  geo_score INTEGER NOT NULL,           -- Scor Geo-localizare (1-100)
  brand_authority_rank TEXT,              -- Rank autoritate brand
  
  -- Analiză strategică (JSON)
  strategic_analysis JSONB NOT NULL,
  
  -- Plan de acțiune (JSON array)
  action_plan_top_3 JSONB NOT NULL,
  
  -- Date de la External Insights
  external_insights JSONB,              -- Google Trends + AI Benchmark
  top_competitors JSONB,               -- Competitori principali
  keyword_data JSONB,                   -- Date cuvinte cheie
  market_trends JSONB,                    -- Tendințe piață
  
  -- Date de la Surgeon (doar Premium)
  surgeon_plan JSONB,                     -- Payload-uri injectare
  
  -- Metadate sistem
  email TEXT,
  plan_type TEXT NOT NULL DEFAULT 'Free',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Indexuri pentru performanță
  INDEX idx_site_analyses_url (url),
  INDEX idx_site_analyses_email (email),
  INDEX idx_site_analyses_created_at (created_at),
  INDEX idx_site_analyses_plan_type (plan_type)
);

-- Comentarii suplimentare
COMMENT ON TABLE site_analyses IS 'Tabel complet pentru stocarea analizelor SEO cu External Insights';
COMMENT ON COLUMN site_analyses.id IS 'UUID unic pentru fiecare analiză';
COMMENT ON COLUMN site_analyses.geo_score IS 'Scor Geo-localizare (1-100)';
COMMENT ON COLUMN site_analyses.external_insights IS 'Date de la Google Trends + AI Benchmark';
COMMENT ON COLUMN site_analyses.surgeon_plan IS 'Payload-uri pentru injectare (doar Premium)';
