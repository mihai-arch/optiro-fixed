import { analyzeSiteStrategy } from '../src/server/strategy-agent.js';
import { scanWebsite } from '../src/server/scanner.js';
import { createClient } from '@supabase/supabase-js';
import { ExternalInsightAgent } from '../src/lib/agents/external-insight-agent.js';

// Tip External Insights pentru logging
type ExternalInsights = any;

// Inițializare Supabase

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

// Funcție de normalizare URL (backend)
function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  
  // Dacă nu începe cu http:// sau https://, adaugă https://
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return `https://${trimmed}`;
  }
  
  return trimmed;
}

// Inițializare Supabase - suport pentru multiple formate de variabile
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Debug: Verificare variabile de mediu
console.log('Environment variables check:', {
  hasSupabaseUrl: !!process.env.SUPABASE_URL,
  hasNextPublicSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
  hasSupabaseServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
  supabaseUrlPrefix: process.env.SUPABASE_URL ? process.env.SUPABASE_URL.substring(0, 20) + '...' : 'undefined',
  serviceKeyPrefix: process.env.SUPABASE_SERVICE_ROLE_KEY ? process.env.SUPABASE_SERVICE_ROLE_KEY.substring(0, 20) + '...' : 'undefined'
});

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:', {
    SUPABASE_URL: process.env.SUPABASE_URL ? 'SET' : 'MISSING',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'MISSING',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SET' : 'MISSING'
  });
  throw new Error('SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY sunt necesare în backend');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Inițializare agenți
const externalAgent = new ExternalInsightAgent();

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
    // Robust body parsing - acceptă string sau object
    let body;
    if (typeof req.body === "string") {
      try {
        body = JSON.parse(req.body);
      } catch (parseError) {
        return res.status(400).json({ 
          error: "Invalid JSON format", 
          received: req.body 
        });
      }
    } else {
      body = req.body || {};
    }

    // Acceptă multiple field names: url | site_url | siteUrl
    const rawUrl = body.url || body.site_url || body.siteUrl;
    const email = body.email || body.user_email; // Suport pentru user_email

    // Validare input
    if (!rawUrl || typeof rawUrl !== 'string') {
      return res.status(400).json({ 
        error: "Invalid URL format", 
        received: rawUrl 
      });
    }

    // Trim whitespace
    const trimmedUrl = rawUrl.trim();
    if (!trimmedUrl) {
      return res.status(400).json({ 
        error: "Invalid URL format", 
        received: rawUrl 
      });
    }

    // Normalizează URL-ul pentru robustness
    const normalizedUrl = normalizeUrl(trimmedUrl);

    // Validare format URL (după normalizare)
    try {
      new URL(normalizedUrl);
    } catch {
      return res.status(400).json({ 
        error: "Invalid URL format", 
        received: rawUrl 
      });
    }

    console.log(`🔍 [api/scan] Începere scanare pentru: ${normalizedUrl}`);

    // Pasul 0: Verificare cache (24h)
    console.log(`🗄️ [api/scan] Verificare cache pentru URL: ${normalizedUrl}`);
    try {
      const { data: cachedAnalysis, error: cacheError } = await supabase
        .from('site_analyses')
        .select('*')
        .eq('url', normalizedUrl.trim())
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // 24h în urmă
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!cacheError && cachedAnalysis) {
        console.log(`[cache] Serving results from database for URL: ${normalizedUrl}`);
        return res.status(200).json({
          success: true,
          data: {
            siteContext: {
              url: { finalUrl: cachedAnalysis.final_url },
              meta: cachedAnalysis.site_meta,
              technical: cachedAnalysis.site_technical,
              content: cachedAnalysis.site_content,
              accessibility: cachedAnalysis.site_accessibility
            },
            strategy: {
              geo_score: cachedAnalysis.geo_score,
              seo_health_score: cachedAnalysis.seo_health_score,
              brand_authority_rank: cachedAnalysis.brand_authority_rank,
              backlinks_site: cachedAnalysis.external_insights?.backlinks_site ?? 0,
              backlinks_competitor_avg: cachedAnalysis.external_insights?.backlinks_competitor_avg ?? 12,
              strategic_analysis: cachedAnalysis.strategic_analysis,
              action_plan_top_3: cachedAnalysis.action_plan_top_3,
              ai_verdict: cachedAnalysis.ai_verdict,
              ai_quote: cachedAnalysis.ai_quote,
              ai_perception_quote: cachedAnalysis.ai_perception_quote,
            },
            external_insights: cachedAnalysis.external_insights,
            cached: true,
            cached_at: cachedAnalysis.created_at
          },
          message: 'Rezultate servite din cache (24h)'
        });
      }
    } catch (cacheCheckError: any) {
      console.error(`❌ [api/scan] Eroare verificare cache: ${cacheCheckError?.message || cacheCheckError}`);
      // Continuăm cu scanarea normală
    }

    // Pasul 1: Scanare site (backend-only, fără proxy)
    console.log(`📡 [api/scan] Scanare site direct de pe server...`);
    
    let siteContext;
    try {
      const scanResult = await scanWebsite(normalizedUrl);
      
      if (!scanResult) {
        throw new Error('Scanarea site-ului a eșuat');
      }
      
      siteContext = scanResult.siteContext;
      console.log(`✅ [api/scan] Scanare completă. URL final: ${siteContext.url.finalUrl}`);
      
    } catch (scanError: any) {
      console.error(`❌ [api/scan] Eroare scanare: ${scanError.message}`);
      
      // Verificăm dacă e eroare 403 Forbidden
      if (scanError.message.includes('403') || scanError.message.includes('Forbidden')) {
        console.log(`🔄 [api/scan] Fallback 403 - trecere directă la agenții AI...`);
        
        try {
          // Pasul 2.1: External Insights (rulează mereu, indiferent de plan)
          console.log(`🔍 [api/scan] Pregătire External Insights pentru 403 fallback...`);
          const externalInsights: ExternalInsights = await externalAgent.getInsights({
            url: { finalUrl: normalizedUrl },
            meta: { title: normalizedUrl, description: `Site: ${normalizedUrl}` },
            technical: { robotsTxt: { exists: false } },
            content: { headings: { flat: { h1: [], h2: [], h3: [] } }, bodyExcerpt2000: `Site: ${normalizedUrl}` },
            accessibility: { images: { total: 0, withAlt: 0, missingAlt: 0 } }
          } as any);
          console.log(`📊 [api/scan] External Insights preluate (fallback)`);
          
          // Pasul 2.2: Strategist cu External Insights și date interne despre brand
          console.log(`🧠 [api/scan] Analiză strategică hibridă (403 fallback)...`);
          const fallbackStrategy = await analyzeSiteStrategy({
            url: { inputUrl: normalizedUrl, requestedUrl: normalizedUrl, finalUrl: normalizedUrl, usedProxy: false, fetchedAtISO: new Date().toISOString() } as any,
            meta: { title: normalizedUrl, description: `Site: ${normalizedUrl}`, keywords: null, canonical: null } as any,
            technical: { robotsTxt: { url: normalizedUrl, exists: false, status: null }, hasCanonical: false, jsonLd: { present: false, count: 0 } } as any,
            content: { headings: { outline: { h1: [], h2: [], h3: [] } }, bodyExcerpt2000: `Site: ${normalizedUrl} - Analiză generată de AI fără HTML` } as any,
            accessibility: { images: { total: 0, withAlt: 0, missingAlt: 0 }, altTexts: [] } as any,
            externalInsights: externalInsights // Include External Insights
          } as any);
          
          if (!fallbackStrategy) {
            return res.status(500).json({ 
              error: 'Analiza SEO a eșuat chiar și cu fallback 403' 
            });
          }
          
          // Returnează fallback response cu External Insights
          return res.status(200).json({
            success: true,
            data: {
              siteContext: {
                url: { inputUrl: normalizedUrl, requestedUrl: normalizedUrl, finalUrl: normalizedUrl, usedProxy: false, fetchedAtISO: new Date().toISOString() },
                meta: { title: normalizedUrl, description: `Site: ${normalizedUrl}`, keywords: null, canonical: null },
                technical: { robotsTxt: { url: normalizedUrl, exists: false, status: null }, hasCanonical: false, jsonLd: { present: false, count: 0 } },
                content: { headings: { outline: { h1: [], h2: [], h3: [] } }, bodyExcerpt2000: `Site: ${normalizedUrl} - Analiză generată de AI fără HTML` },
                accessibility: { images: { total: 0, withAlt: 0, missingAlt: 0 }, altTexts: [] }
              },
              strategy: fallbackStrategy,
              external_insights: externalInsights
            },
            message: 'Analiză generată hibrid (403 fallback) cu date interne despre brand',
            fallback_mode: '403_hybrid'
          });
          
        } catch (fallbackError: any) {
          console.error(`❌ [api/scan] Eroare fallback 403: ${fallbackError.message}`);
          return res.status(500).json({ 
            error: 'Analiza SEO a eșuat complet (403 fallback)' 
          });
        }
      } else {
        // Pentru alte erori, folosim fallback-ul original
        console.log(`🔄 [api/scan] Fallback - trimitere URL către Groq...`);
        
        try {
          const fallbackStrategy = await analyzeSiteStrategy({
            url: { inputUrl: normalizedUrl, requestedUrl: normalizedUrl, finalUrl: normalizedUrl, usedProxy: false, fetchedAtISO: new Date().toISOString() } as any,
            meta: { title: normalizedUrl, description: `Site: ${normalizedUrl}`, keywords: null, canonical: null } as any,
            technical: { robotsTxt: { url: normalizedUrl, exists: false, status: null }, hasCanonical: false, jsonLd: { present: false, count: 0 } } as any,
            content: { headings: { outline: { h1: [], h2: [], h3: [] } }, bodyExcerpt2000: `Site: ${normalizedUrl}` } as any,
            accessibility: { images: { total: 0, withAlt: 0, missingAlt: 0 }, altTexts: [] } as any,
            externalInsights: null as any // Fallback fără External Insights
          } as any);
          
          if (!fallbackStrategy) {
            return res.status(500).json({ 
              error: 'Analiza SEO a eșuat chiar și cu fallback' 
            });
          }
          
          // Returnează fallback response fără salvare în DB
          return res.status(200).json({
            success: true,
            data: {
              siteContext: {
                url: { inputUrl: normalizedUrl, requestedUrl: normalizedUrl, finalUrl: normalizedUrl, usedProxy: false, fetchedAtISO: new Date().toISOString() },
                meta: { title: normalizedUrl, description: `Site: ${normalizedUrl}`, keywords: null, canonical: null },
                technical: { robotsTxt: { url: normalizedUrl, exists: false, status: null }, hasCanonical: false, jsonLd: { present: false, count: 0 } },
                content: { headings: { outline: { h1: [], h2: [], h3: [] } }, bodyExcerpt2000: `Site: ${normalizedUrl}` },
                accessibility: { images: { total: 0, withAlt: 0, missingAlt: 0 }, altTexts: [] }
              },
              strategy: fallbackStrategy
            },
            message: 'Analiză generată cu date limitate (site-ul a blocat scanarea)'
          });
          
        } catch (fallbackError: any) {
          console.error(`❌ [api/scan] Eroare fallback Groq: ${fallbackError.message}`);
          return res.status(500).json({ 
            error: 'Analiza SEO a eșuat complet' 
          });
        }
      }
    }

    // Pasul 2: Analiză cu Groq (Llama 3.3 70B)
    console.log(`🤖 [api/scan] Analiză cu Groq Llama 3.3 70B...`);
    
    // Pasul 2.1: External Insights (rulează mereu, indiferent de plan)
    console.log(`🔍 [api/scan] Pregătire External Insights...`);
    const externalInsights: ExternalInsights = await externalAgent.getInsights(siteContext);
    console.log(`📊 [api/scan] External Insights preluate`);
    
    // Pasul 2.2: Strategist cu External Insights
    console.log(`🧠 [api/scan] Analiză strategică cu External Insights...`);
    const strategy = await analyzeSiteStrategy(siteContext, externalInsights);
    
    if (!strategy) {
      return res.status(500).json({ 
        error: 'Analiza SEO a eșuat' 
      });
    }

    console.log("🔄 [api/scan] Cache refresh deployed at:", new Date().toISOString());

    // Pasul 3: Salvare în Supabase (Fail-Safe)
    let savedAnalysis = null;
    let saveSuccess = false;
    
    try {
      const analysisData = {
        url: normalizedUrl.trim(),
        final_url: siteContext.url.finalUrl || null,
        
        // Metadate site (din siteContext.meta)
        title: siteContext.meta?.title || null,
        description: siteContext.meta?.description || null,
        keywords: siteContext.meta?.keywords || null,
        canonical: siteContext.meta?.canonical || null,
        
        // Date tehniche (din siteContext.technical)
        robots_txt_exists: siteContext.technical?.robotsTxt?.exists || false,
        has_canonical: siteContext.technical?.hasCanonical || false,
        json_ld_present: siteContext.technical?.jsonLd?.present || false,
        json_ld_count: siteContext.technical?.jsonLd?.count || 0,
        
        // Scoruri SEO principale
        geo_score: strategy.geo_score || 0,
        seo_health_score: strategy.seo_health_score || 0,
        brand_authority_rank: strategy.brand_authority_rank || null,
        
        // AI Perception și verdict
        ai_perception_quote: strategy.ai_quote || strategy.ai_perception_quote || null,
        ai_verdict: strategy.ai_verdict || null,
        ai_quote: strategy.ai_quote || null,
        
        // Backlinks (salvate în external_insights ca JSONB)
        
        // Plan acțiune (doar action_plan_top_3 există în schema)
        action_plan_top_3: strategy.action_plan_top_3,
        
        // Date de la External Insights + backlinks din strategy
        external_insights: {
          ...(externalInsights || {}),
          backlinks_site: strategy.backlinks_site ?? 0,
          backlinks_competitor_avg: strategy.backlinks_competitor_avg ?? 12,
        },
        top_competitors: externalInsights?.topCompetitors || [],
        market_trends: externalInsights?.marketTrends || {},
        
        // Metadate sistem
        user_email: email ? email.toLowerCase().trim() : null,
        full_report_content: strategy.full_report_content || null,
        
        // Noile coloane din schema completă
        keyword_data: externalInsights?.keywordData || {},
        site_accessibility: siteContext.accessibility || {},
        site_content: siteContext.content || {},
        site_meta: siteContext.meta || {},
        site_technical: siteContext.technical || {},
        strategic_analysis: strategy.strategic_analysis || {},
        
        // Câmpuri noi pentru email
        generated_email: null, // Va fi generat ulterior
        email_subject: null, // Va fi generat ulterior
        email_sent_at: null // Va fi setat la trimitere
      };

      // Log pentru debugging (fără date sensibile)
      console.log(`💾 [api/scan] Salvare analiză în Supabase pentru: ${normalizedUrl}`);
      console.log(`📊 [api/scan] Date structurate pentru salvare:`, {
        url: analysisData.url ? 'SET' : 'NULL',
        final_url: analysisData.final_url ? 'SET' : 'NULL',
        geo_score: analysisData.geo_score,
        brand_authority_rank: analysisData.brand_authority_rank ? 'SET' : 'NULL',
        external_insights: analysisData.external_insights ? 'SET' : 'NULL',
        user_email: analysisData.user_email ? 'SET' : 'NULL'
      });
      
      const { data: savedData, error: saveError } = await supabase
        .from('site_analyses')
        .insert([analysisData])
        .select()
        .single();

      if (saveError) {
        throw saveError;
      }
      
      savedAnalysis = savedData;
      saveSuccess = true;
      console.log(`✅ [api/scan] Analiză salvată cu succes`);
      
    } catch (dbError) {
      console.error('❌ [api/scan] Eroare salvare în baza de date');
      console.log('⚠️ [api/scan] Continuare fără salvare în baza de date...');
      // NU arunca eroarea - continuăm cu rezultatele de la Groq
    }

    // Returnare rezultate
    return res.status(200).json({
      success: true,
      data: {
        siteContext: {
          url: siteContext.url,
          meta: siteContext.meta,
          technical: siteContext.technical,
          content: siteContext.content,
          accessibility: siteContext.accessibility
        },
        strategy: {
          geo_score: strategy.geo_score,
          seo_health_score: strategy.seo_health_score ?? 0,
          brand_authority_rank: strategy.brand_authority_rank,
          backlinks_site: strategy.backlinks_site ?? 0,
          backlinks_competitor_avg: strategy.backlinks_competitor_avg ?? 12,
          strategic_analysis: strategy.strategic_analysis,
          action_plan_top_3: strategy.action_plan_top_3,
          ai_verdict: strategy.ai_verdict ?? null,
          ai_quote: strategy.ai_quote ?? null,
          ai_perception_quote: strategy.ai_perception_quote ?? strategy.ai_quote ?? null,
          external_insights: strategy.external_insights ?? null,
        },
        analysis_id: savedAnalysis?.id,
        saved_to_database: saveSuccess
      },
      message: 'Scanare și analiză completate cu succes'
    });

  } catch (error) {
    console.error('❌ [api/scan] Eroare:', error);
    
    // Erori specifice
    if (error instanceof Error) {
      if (error.message.includes('GROQ_API_KEY')) {
        return res.status(500).json({ 
          error: 'Configurare API Groq invalidă' 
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

      if (error.message.includes('SUPABASE')) {
        return res.status(500).json({ 
          error: 'Eroare conectare bază de date' 
        });
      }
    }

    return res.status(500).json({ 
      error: 'Eroare internă de server' 
    });
  }
}
