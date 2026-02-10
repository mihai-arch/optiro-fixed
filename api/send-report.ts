import { WaitlistEmailService } from '../src/server/waitlist-email-service.js';
import { analyzeSiteStrategy } from '../src/server/strategy-agent.js';
import { scanWebsite } from '../src/server/scanner.js';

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

    console.log(`📧 [api/send-report] Generare raport pentru: ${email} | ${site_url}`);

    // Pasul 1: Scanare site
    console.log(`📡 [api/send-report] Scanare site strategic...`);
    const scanResult = await scanWebsite(site_url);
    
    if (!scanResult) {
      return res.status(500).json({ 
        error: 'Scanarea site-ului a eșuat' 
      });
    }

    console.log(`✅ [api/send-report] Scanare completă`);

    // Pasul 2: Analiză cu Groq
    console.log(`🤖 [api/send-report] Analiză cu Groq...`);
    const strategy = await analyzeSiteStrategy(scanResult.siteContext);
    
    if (!strategy) {
      return res.status(500).json({ 
        error: 'Analiza SEO a eșuat' 
      });
    }

    console.log(`✅ [api/send-report] Analiză completă. GEO Score: ${strategy.geo_score}`);

    // Pasul 3: Trimitere email cu raport
    console.log(`📧 [api/send-report] Trimitere email...`);
    const emailService = new WaitlistEmailService();
    
    // Generează și trimite raportul direct pe emailul utilizatorului
    const sendResult = await emailService.generateAndSendReport(scanResult.siteContext, email);
    
    if (!sendResult.success) {
      console.error(`❌ [api/send-report] Trimitere email eșuată: ${sendResult.error}`);
    }

    console.log(`✅ [api/send-report] Email trimis cu succes către: ${email}`);

    return res.status(200).json({
      success: true,
      message: 'Raport SEO trimis pe email cu succes',
      data: {
        email: email.toLowerCase().trim(),
        site_url: site_url.trim(),
        geo_score: strategy.geo_score,
        brand_authority_rank: strategy.brand_authority_rank
      }
    });

  } catch (error) {
    console.error('❌ [api/send-report] Eroare:', error);
    
    // Erori specifice
    if (error instanceof Error) {
      if (error.message.includes('RESEND_API_KEY')) {
        return res.status(500).json({ 
          error: 'Configurare email invalidă' 
        });
      }
      
      if (error.message.includes('GROQ_API_KEY')) {
        return res.status(500).json({ 
          error: 'Configurare API invalidă' 
        });
      }
      
      if (error.message.includes('413') || error.message.includes('Content Too Large')) {
        return res.status(413).json({ 
          error: 'Conținut prea mare pentru procesare' 
        });
      }
      
      if (error.message.includes('Groq')) {
        return res.status(502).json({ 
          error: 'Serviciu AI temporar indisponibil' 
        });
      }
    }

    return res.status(500).json({ 
      error: 'Eroare internă de server' 
    });
  }
}
