-- Creare tabel market_intelligence pentru stocarea datelor despre nișe și trenduri
-- Optimizat pentru caching inteligent al datelor despre industrii

-- Ștergere tabel existent (dacă există)
DROP TABLE IF EXISTS market_intelligence;

-- Creare tabel nou cu structură completă
CREATE TABLE market_intelligence (
  -- ID unic pentru fiecare înregistrare
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificare nișă/industria
  niche_name TEXT NOT NULL,              -- ex: "Beauty", "Fashion", "Technology"
  niche_category TEXT,                    -- ex: "E-commerce", "SaaS", "News"
  keywords TEXT[],                        -- Cuvinte cheie specifice nișei
  
  -- Date despre trenduri (cache de la API-uri externe)
  google_trends_data JSONB,               -- Date de la Google Trends API
  market_size_data JSONB,                 -- Dimensiune piață, growth rate
  competitor_data JSONB,                  -- Competitori principali în nișă
  
  -- Date generate de AI (cache)
  ai_generated_insights JSONB,             -- Analize generate de LLM
  industry_benchmarks JSONB,               -- Benchmarks SEO pentru industrie
  common_patterns JSONB,                   -- Pattern-uri comune în nișă
  
  -- Metadate și caching
  data_sources TEXT[],                     -- Surse de date folosite
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  cache_valid_until TIMESTAMP WITH TIME ZONE, -- Când expiră cache-ul
  
  -- Scoruri și validare
  confidence_score DECIMAL(3,2),         -- Scor încredere date (0.00-1.00)
  is_active BOOLEAN DEFAULT TRUE,           -- Dacă datele sunt valide
  
  -- Indexuri pentru performanță
  INDEX idx_market_intelligence_niche (niche_name),
  INDEX idx_market_intelligence_category (niche_category),
  INDEX idx_market_intelligence_updated (last_updated),
  INDEX idx_market_intelligence_cache_valid (cache_valid_until),
  INDEX idx_market_intelligence_active (is_active)
);

-- Comentarii suplimentare
COMMENT ON TABLE market_intelligence IS 'Tabel pentru caching inteligent al datelor despre nișe și trenduri industriale';
COMMENT ON COLUMN market_intelligence.niche_name IS 'Numele nișei (ex: Beauty, Fashion, Technology)';
COMMENT ON COLUMN market_intelligence.google_trends_data IS 'Date cache de la Google Trends API';
COMMENT ON COLUMN market_intelligence.ai_generated_insights IS 'Analize generate de AI pentru nișă';
COMMENT ON COLUMN market_intelligence.cache_valid_until IS 'Data când expiră cache-ul (optimizare costuri)';

-- Trigger pentru actualizare automată a cache_valid_until
CREATE OR REPLACE FUNCTION update_cache_valid_until()
RETURNS TRIGGER AS $$
BEGIN
  -- Setăm cache-ul să expire după 7 zile
  NEW.cache_valid_until = NEW.last_updated + INTERVAL '7 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_cache_valid_until
  BEFORE INSERT OR UPDATE ON market_intelligence
  FOR EACH ROW
  EXECUTE FUNCTION update_cache_valid_until();
