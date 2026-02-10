-- Adăugare coloane pentru email template și persistență
-- Actualizare tabel site_analyses pentru a stoca email-ul generat

-- Adăugare coloane noi
ALTER TABLE site_analyses 
ADD COLUMN IF NOT EXISTS user_email TEXT,
ADD COLUMN IF NOT EXISTS generated_email TEXT,
ADD COLUMN IF NOT EXISTS email_subject TEXT,
ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS ai_verdict TEXT,
ADD COLUMN IF NOT EXISTS ai_quote TEXT;

-- Comentarii pentru noile coloane
COMMENT ON COLUMN site_analyses.user_email IS 'Email-ul utilizatorului pentru trimitere raport';
COMMENT ON COLUMN site_analyses.generated_email IS 'Conținut HTML al email-ului generat';
COMMENT ON COLUMN site_analyses.email_subject IS 'Subiectul email-ului generat';
COMMENT ON COLUMN site_analyses.email_sent_at IS 'Data când a fost trimis email-ul';
COMMENT ON COLUMN site_analyses.ai_verdict IS 'Verdictul final generat de AI';
COMMENT ON COLUMN site_analyses.ai_quote IS 'Citatul tensionat generat de AI';

-- Index pentru performanță pe email
CREATE INDEX IF NOT EXISTS idx_site_analyses_user_email ON site_analyses(user_email);
CREATE INDEX IF NOT EXISTS idx_site_analyses_email_sent_at ON site_analyses(email_sent_at);
