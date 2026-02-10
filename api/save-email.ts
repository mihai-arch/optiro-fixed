import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { generateEmailTemplate } from '../src/utils/email-template.js';
import { Resend } from 'resend';

// ✅ SOLUTION: Lazy initialization - NU instanțiem clienții la top-level
let supabaseClient: SupabaseClient | null = null;
let resendClient: Resend | null = null;

// Helper function pentru Supabase client
function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                        process.env.SUPABASE_ANON_KEY || 
                        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("CRITICAL: Supabase variables are missing");
      console.log("Available env vars:", Object.keys(process.env).filter(k => k.includes('SUPABASE')));
      throw new Error("Missing Supabase configuration");
    }

    console.log("✓ Initializing Supabase client");
    supabaseClient = createClient(supabaseUrl, supabaseKey);
  }
  return supabaseClient;
}

// Helper function pentru Resend client
function getResendClient(): Resend {
  if (!resendClient) {
    const resendApiKey = process.env.RESEND_API_KEY;
    
    if (!resendApiKey) {
      console.error("CRITICAL: Resend API key is missing");
      throw new Error("Missing Resend API key");
    }

    console.log("✓ Initializing Resend client");
    resendClient = new Resend(resendApiKey);
  }
  return resendClient;
}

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
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, url, strategy, siteContext } = req.body;

    // Validate input
    if (!email || !url) {
      return res.status(400).json({ 
        error: 'Email and URL are required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Invalid email format' 
      });
    }

    // Generate email template with all available data
    const scanDate = new Date().toLocaleDateString('ro-RO');
    
    // Build trends highlights from external_insights if available
    const trendsHighlights: string[] = [];
    if (strategy?.external_insights?.trends?.topTopics) {
      strategy.external_insights.trends.topTopics.slice(0, 3).forEach((t: any) => {
        if (t.topic && t.momentum) {
          const icon = t.momentum === 'rising' ? '📈' : t.momentum === 'declining' ? '📉' : '➡️';
          trendsHighlights.push(`${icon} ${t.topic} – tendință: ${t.momentum}`);
        }
      });
    }
    
    const emailTemplate = generateEmailTemplate({
      url: url.trim(),
      email: email.trim(),
      strategy: strategy || {},
      scanDate,
      seoScore: strategy?.seo_health_score ?? 0,
      backlinksRelevant: strategy?.backlinks_site ?? 0,
      competitorBacklinksRange: strategy?.backlinks_competitor_avg 
        ? `${Math.max(0, strategy.backlinks_competitor_avg - 4)}–${strategy.backlinks_competitor_avg + 4}`
        : '10–16',
      trendsHighlights: trendsHighlights.length > 0 ? trendsHighlights : undefined,
    });

    console.log(`[api/save-email] Generated email template for: ${email}`);

    // ✅ Lazy init: get clients INSIDE the handler
    let resend: Resend;
    let supabase: SupabaseClient;

    try {
      resend = getResendClient();
      supabase = getSupabaseClient();
    } catch (initError) {
      console.error('[api/save-email] Initialization error:', initError);
      return res.status(500).json({ 
        error: 'Service configuration error. Please contact support.',
        details: initError instanceof Error ? initError.message : 'Unknown error'
      });
    }

    // Send email via Resend
    try {
      const { data, error } = await resend.emails.send({
        from: 'OptiRO.ai <onboarding@resend.dev>', // Using Resend test domain (pre-verified)
        to: [email.trim()],
        subject: emailTemplate.subject,
        html: emailTemplate.htmlContent,
        text: emailTemplate.textContent,
      });

      if (error) {
        console.error('[api/save-email] Resend error:', error);
        throw new Error(`Failed to send email: ${error.message}`);
      }

      console.log(`[api/save-email] ✓ Email sent successfully. ID: ${data?.id}`);

      // ✅ FIX: First find the record ID, then update by ID (Supabase doesn't support order/limit on update)
      const updatePayload = {
        user_email: email.trim(),
        generated_email: emailTemplate.htmlContent,
        email_subject: emailTemplate.subject,
        email_sent_at: new Date().toISOString(),
        
        // Map strategy fields to correct schema columns
        geo_score: strategy?.geo_score ?? null,
        seo_health_score: strategy?.seo_health_score ?? null,
        brand_authority_rank: strategy?.brand_authority_rank ?? null,
        ai_verdict: strategy?.ai_verdict ?? null,
        ai_quote: strategy?.ai_quote ?? null,
        ai_perception_quote: strategy?.ai_quote ?? strategy?.ai_perception_quote ?? null,
        
        // Store action plan as JSONB (no JSON.stringify - Supabase handles JSONB natively)
        action_plan_top_3: strategy?.action_plan_top_3 ?? null,
        
        // Store strategic analysis as JSONB
        strategic_analysis: strategy?.strategic_analysis ?? null,
        
        // Store external insights (include backlinks)
        external_insights: strategy?.external_insights 
          ? { ...strategy.external_insights, backlinks_site: strategy?.backlinks_site ?? 0, backlinks_competitor_avg: strategy?.backlinks_competitor_avg ?? 12 }
          : { backlinks_site: strategy?.backlinks_site ?? 0, backlinks_competitor_avg: strategy?.backlinks_competitor_avg ?? 12 },
        
        // Completăm și datele din siteContext dacă sunt disponibile
        ...(siteContext ? {
          final_url: siteContext.url?.finalUrl ?? null,
          title: siteContext.meta?.title ?? null,
          description: siteContext.meta?.description ?? null,
          keywords: siteContext.meta?.keywords ?? null,
          canonical: siteContext.meta?.canonical ?? null,
          robots_txt_exists: siteContext.technical?.robotsTxt?.exists ?? false,
          has_canonical: siteContext.technical?.hasCanonical ?? false,
          json_ld_present: siteContext.technical?.jsonLd?.present ?? false,
          json_ld_count: siteContext.technical?.jsonLd?.count ?? 0,
          site_meta: siteContext.meta ?? null,
          site_technical: siteContext.technical ?? null,
          site_content: siteContext.content ?? null,
          site_accessibility: siteContext.accessibility ?? null,
        } : {}),
      };

      console.log('[api/save-email] Finding record to update for URL:', url.trim());

      // Step 1: Find the most recent record for this URL
      const { data: existingRecord, error: findError } = await supabase
        .from('site_analyses')
        .select('id')
        .eq('url', url.trim())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (findError || !existingRecord) {
        // No existing record - insert new one
        console.log('[api/save-email] No existing record found, inserting new record');
        const { error: insertError } = await supabase
          .from('site_analyses')
          .insert([{ url: url.trim(), ...updatePayload }]);
        
        if (insertError) {
          console.error('[api/save-email] Supabase insert error:', insertError);
          console.warn('[api/save-email] ⚠️ Email sent but database save failed');
        } else {
          console.log('[api/save-email] ✓ New record inserted successfully');
        }
      } else {
        // Step 2: Update by ID (reliable)
        const { data: updateData, error: updateError } = await supabase
          .from('site_analyses')
          .update(updatePayload)
          .eq('id', existingRecord.id)
          .select();

        if (updateError) {
          console.error('[api/save-email] Supabase update error:', updateError);
          console.warn('[api/save-email] ⚠️ Email sent but database update failed');
        } else {
          console.log('[api/save-email] ✓ Database updated successfully for ID:', existingRecord.id);
        }
      }

      return res.status(200).json({ 
        success: true,
        message: 'Email sent successfully',
        subject: emailTemplate.subject,
        emailId: data?.id,
        dbUpdated: !updateError
      });

    } catch (resendError) {
      console.error('[api/save-email] Resend sending error:', resendError);
      
      // Still save to database even if email sending failed
      try {
        const updatePayload = {
          user_email: email.trim(),
          generated_email: emailTemplate.htmlContent,
          email_subject: emailTemplate.subject,
          geo_score: strategy?.geo_score ?? null,
          seo_health_score: strategy?.seo_health_score ?? null,
          brand_authority_rank: strategy?.brand_authority_rank ?? null,
          ai_verdict: strategy?.ai_verdict ?? null,
          ai_quote: strategy?.ai_quote ?? null,
          action_plan_top_3: strategy?.action_plan_top_3 ?? null,
          strategic_analysis: strategy?.strategic_analysis ?? null,
          external_insights: strategy?.external_insights 
            ? { ...strategy.external_insights, backlinks_site: strategy?.backlinks_site ?? 0, backlinks_competitor_avg: strategy?.backlinks_competitor_avg ?? 12 }
            : { backlinks_site: strategy?.backlinks_site ?? 0, backlinks_competitor_avg: strategy?.backlinks_competitor_avg ?? 12 },
        };

        // Find by ID first to avoid broken order/limit on update
        const { data: rec, error: findErr } = await supabase
          .from('site_analyses').select('id').eq('url', url.trim())
          .order('created_at', { ascending: false }).limit(1).single();

        if (!findErr && rec) {
          const { error: updateError } = await supabase
            .from('site_analyses').update(updatePayload).eq('id', rec.id);
          if (updateError) {
            console.error('[api/save-email] Supabase fallback update error:', updateError);
          } else {
            console.log('[api/save-email] ✓ Database updated (email failed but data saved)');
          }
        } else {
          await supabase.from('site_analyses').insert([{ url: url.trim(), ...updatePayload }]);
        }
      } catch (dbError) {
        console.error('[api/save-email] Database fallback error:', dbError);
      }

      return res.status(500).json({ 
        error: 'Failed to send email. Please try again later.',
        details: resendError instanceof Error ? resendError.message : 'Unknown error'
      });
    }

  } catch (error) {
    console.error('[api/save-email] Unhandled error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}