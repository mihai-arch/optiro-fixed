import { Resend } from 'resend';
import type { SiteContext } from './scanner.js';
import type { StrategyAnalysis } from './strategy-agent.js';
import { analyzeSiteStrategy } from './strategy-agent.js';
import { SerperAPI } from './serper-api.js';

export interface EmailReport {
  to: string;
  subject: string;
  html: string;
}

export class WaitlistEmailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY || 're_RtVaPW2G_2HcMqKDW1cJDPweMVVKpcZe5');
  }

  async generateSEORReport(siteContext: SiteContext): Promise<EmailReport> {
    try {
      // Get strategy analysis using Groq
      const strategyAnalysis = await analyzeSiteStrategy(siteContext);
      
      // Get search insights
      const extractedKeywords = this.extractKeywordsFromContent(siteContext);
      const searchInsights = await SerperAPI.getSearchInsights(extractedKeywords);

      // Generate email content
      const subject = `Raport SEO OptiRO - ${strategyAnalysis.brand_authority_rank} | Scor: ${strategyAnalysis.geo_score}/100`;
      
      const html = this.generateEmailHTML(siteContext, strategyAnalysis, searchInsights);

      return {
        to: 'enciumihai123@gmail.com', // Default waitlist email
        subject,
        html
      };
    } catch (error) {
      console.error('[WaitlistEmailService] Error generating report:', error);
      throw error;
    }
  }

  private generateEmailHTML(
    siteContext: SiteContext, 
    strategyAnalysis: StrategyAnalysis,
    searchInsights: any
  ): string {
    const siteUrl = siteContext.url.finalUrl;
    const siteTitle = siteContext.meta.title || 'Site Fără Titlu';
    
    return `
<!DOCTYPE html>
<html lang="ro">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Raport SEO OptiRO</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .score-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
        .action-item { background: #e8f4fd; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #2196F3; }
        .competitor { background: #fff3e0; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #ff9800; }
        .cta { background: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }
        .cta a { color: white; text-decoration: none; font-weight: bold; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        h1 { margin: 0; font-size: 28px; }
        h2 { color: #667eea; margin-top: 30px; }
        h3 { color: #333; margin-top: 20px; }
        .score { font-size: 36px; font-weight: bold; color: #667eea; }
        .rank { font-size: 18px; font-weight: bold; color: #764ba2; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 Raport SEO Complet OptiRO</h1>
            <p>Analiză detaliată pentru creșterea vizibilității în motoarele de căutare AI</p>
        </div>
        
        <div class="content">
            <div class="score-box">
                <h2>📊 Scor SEO General</h2>
                <div class="score">${strategyAnalysis.geo_score}/100</div>
                <div class="rank">${strategyAnalysis.brand_authority_rank}</div>
                <p><strong>Site analizat:</strong> <a href="${siteUrl}" target="_blank">${siteTitle}</a></p>
            </div>

            <div class="score-box">
                <h2>🤖 Percepția AI</h2>
                <p><em>${strategyAnalysis.strategic_analysis.ai_perception}</em></p>
            </div>

            <div class="score-box">
                <h2>⚠️ Critical Gap</h2>
                <p><strong>${strategyAnalysis.strategic_analysis.critical_gap}</strong></p>
            </div>

            <h2>🎯 Plan de Acțiune - Top 3 Priorități</h2>
            ${strategyAnalysis.action_plan_top_3.map((action, index) => `
                <div class="action-item">
                    <h3>${index + 1}. ${action.task}</h3>
                    <p><strong>Impact:</strong> ${action.impact}</p>
                </div>
            `).join('')}

            ${searchInsights ? `
                <h2>🔍 Analiza Competitivă</h2>
                ${searchInsights.topCompetitors.slice(0, 3).map((competitor: any, index: number) => `
                    <div class="competitor">
                        <h3>${index + 1}. ${competitor.title}</h3>
                        <p><strong>URL:</strong> <a href="${competitor.link}" target="_blank">${competitor.link}</a></p>
                        <p><strong>Snippet:</strong> ${competitor.snippet}</p>
                    </div>
                `).join('')}

                <div class="score-box">
                    <h2>📈 Tendințe de Piață</h2>
                    <p><strong>Dificultate medie:</strong> ${searchInsights.marketTrends.averageDifficulty.toFixed(1)}</p>
                    <p><strong>CPC mediu:</strong> €${searchInsights.marketTrends.averageCpc.toFixed(2)}</p>
                    <p><strong>Volum total lunar:</strong> ${searchInsights.marketTrends.totalVolume.toLocaleString()}</p>
                </div>
            ` : ''}

            <div class="cta">
                <h3>🎯 Pregătit să crești ROI-ul SEO?</h3>
                <p>OptiRO te poate ajuta să implementezi toate aceste optimizări și să devii lider în nișa ta.</p>
                <p><a href="https://optiro.ai">Începe Optimizarea Acum →</a></p>
            </div>

            <div class="footer">
                <p>Acest raport a fost generat de OptiRO Strategy Agent folosind analiza AI avansată.</p>
                <p>© 2026 OptiRO - Generative Engine Optimization pentru România</p>
            </div>
        </div>
    </div>
</body>
</html>`;
  }

  private extractKeywordsFromContent(siteContext: SiteContext): string[] {
    const keywords: string[] = [];
    
    if (siteContext.meta?.title) {
      keywords.push(...siteContext.meta.title.toLowerCase().split(/\s+/).filter(w => w.length > 3));
    }
    
    if (siteContext.meta?.description) {
      keywords.push(...siteContext.meta.description.toLowerCase().split(/\s+/).filter(w => w.length > 3));
    }
    
    if (siteContext.content?.headings) {
      const { h1, h2, h3 } = siteContext.content.headings.flat;
      keywords.push(...h1.map(h => h.toLowerCase().split(/\s+/)).flat());
      keywords.push(...h2.map(h => h.toLowerCase().split(/\s+/)).flat());
      keywords.push(...h3.map(h => h.toLowerCase().split(/\s+/)).flat());
    }
    
    return [...new Set(keywords)]
      .filter(keyword => !this.isStopWord(keyword))
      .slice(0, 10);
  }

  private isStopWord(word: string): boolean {
    const stopWords = ['și', 'din', 'pentru', 'cu', 'de', 'la', 'în', 'care', 'este', 'sunt', 'mai', 'se', 'o', 'un', 'a', 'pe', 'acesta', 'aceasta', 'acestia'];
    return stopWords.includes(word);
  }

  async sendReport(report: EmailReport): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.resend.emails.send({
        from: 'raporturi@optiro.ai',
        to: report.to,
        subject: report.subject,
        html: report.html,
      });

      console.log('[WaitlistEmailService] Email sent successfully:', result);
      return { success: true };
    } catch (error) {
      console.error('[WaitlistEmailService] Error sending email:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async generateAndSendReport(siteContext: SiteContext, userEmail?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const report = await this.generateSEORReport(siteContext);
      
      // Override email if provided
      if (userEmail) {
        report.to = userEmail;
      }

      return await this.sendReport(report);
    } catch (error) {
      console.error('[WaitlistEmailService] Error in generateAndSendReport:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
}
