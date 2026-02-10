import { createClient } from '@supabase/supabase-js';

// Tipuri pentru request/response Vercel
type Request = {
  body: any;
  method: string;
  headers: Record<string, string>;
};

type Response = {
  status: (code: number) => Response;
  json: (data: any) => Response;
  setHeader: (name: string, value: string) => Response;
  end: () => Response;
};

// Inițializare Supabase cu service role key (backend only)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY sunt necesare în backend');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export default async function handler(req: Request, res: Response) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ 
      error: 'Method not allowed. Use POST.' 
    });
  }

  try {
    // Robust body parsing
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { email, site_url } = body;

    // Validare input
    if (!email || !site_url) {
      return res.status(400).json({ 
        error: 'Email și site_url sunt obligatorii' 
      });
    }

    // Validare format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Format email invalid' 
      });
    }

    // Validare format URL
    try {
      new URL(site_url);
    } catch {
      return res.status(400).json({ 
        error: 'Format URL invalid' 
      });
    }

    console.log(`📝 [api/lead] Salvare lead: ${email} | ${site_url}`);

    // Salvare în Supabase
    const { data, error } = await supabase
      .from('leads')
      .insert([
        {
          email: email.toLowerCase().trim(),
          site_url: site_url.trim(),
          created_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('❌ [api/lead] Eroare Supabase:', error);
      return res.status(500).json({ 
        error: 'Eroare la salvarea lead-ului' 
      });
    }

    console.log(`✅ [api/lead] Lead salvat cu succes:`, data);

    return res.status(200).json({ 
      success: true,
      lead: data,
      message: 'Lead salvat cu succes'
    });

  } catch (error) {
    console.error('❌ [api/lead] Eroare server:', error);
    return res.status(500).json({ 
      error: 'Eroare internă de server' 
    });
  }
}
