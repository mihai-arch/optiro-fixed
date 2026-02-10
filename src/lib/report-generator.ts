import { PendingChange } from './OptimizationEngine';
import { ROIMetrics, ROICalculator, KeywordData } from './roi-calculator';
import { TrialManager } from './trial-manager';

export interface ExecutiveReportData {
  trialData: {
    startDate: string;
    endDate: string;
    daysUsed: number;
    pagesModified: number;
    maxPagesAllowed: number;
    planType: string;
  };
  roiMetrics: ROIMetrics;
  appliedChanges: PendingChange[];
  siteAnalysis: {
    totalPages: number;
    optimizedPages: number;
    pagesRemaining: number;
    estimatedTotalSavings: number;
    estimatedTotalExposure: number;
  };
  keywords: KeywordData[];
  performanceData: {
    previousSEOScore: number;
    currentSEOScore: number;
    projectedSEOScore: number;
    trafficIncrease: number;
    rankingImprovement: number;
  };
}

export interface ReportSection {
  title: string;
  content: string;
  type: 'summary' | 'list' | 'metrics' | 'comparison' | 'projection';
  data?: any;
}

export class ExecutiveReportGenerator {
  private static readonly COMPANY_INFO = {
    name: 'OptiRO.ai',
    website: 'https://optiro.ai',
    email: 'contact@optiro.ai',
    phone: '+40 722 123 456'
  };

  private static readonly UPGRADE_URL = 'https://optiro.ai/pricing';

  static generateReportData(
    engine: any,
    keywords: KeywordData[],
    previousSEOScore: number = 50,
    currentSEOScore: number = 65
  ): ExecutiveReportData {
    const trialManager = TrialManager.getInstance();
    const trialStatus = trialManager.getTrialStatus();
    const approvalQueue = engine.getApprovalQueue();
    const appliedChanges = approvalQueue.changes.filter(c => c.status === 'applied');

    const roiMetrics = ROICalculator.calculateROI({
      appliedChanges,
      pendingChanges: approvalQueue.changes.filter(c => c.status === 'pending'),
      rejectedChanges: approvalQueue.changes.filter(c => c.status === 'rejected'),
      previousSEOScore,
      currentSEOScore,
      keywordsIdentified: keywords,
    });

    // Site analysis for future potential
    const totalPages = 50; // Mock: would come from site scan
    const optimizedPages = appliedChanges.length;
    const pagesRemaining = totalPages - optimizedPages;
    
    // Estimate total potential if all pages were optimized
    const avgSavingsPerPage = appliedChanges.length > 0 
      ? roiMetrics.savings.totalSavings / appliedChanges.length 
      : 150; // Default estimate
    const avgExposurePerPage = appliedChanges.length > 0 
      ? roiMetrics.exposureValue.monthlyExposureValue / appliedChanges.length 
      : 500; // Default estimate

    return {
      trialData: {
        startDate: trialStatus?.startDate?.toString() || new Date().toISOString(),
        endDate: trialStatus?.endDate?.toString() || new Date().toISOString(),
        daysUsed: trialStatus?.daysRemaining !== undefined ? 7 - trialStatus.daysRemaining : 0,
        pagesModified: trialStatus?.pagesModified || 0,
        maxPagesAllowed: trialStatus?.maxPagesAllowed || 3,
        planType: trialStatus?.planType || 'normal',
      },
      roiMetrics,
      appliedChanges,
      siteAnalysis: {
        totalPages,
        optimizedPages,
        pagesRemaining,
        estimatedTotalSavings: avgSavingsPerPage * totalPages,
        estimatedTotalExposure: avgExposurePerPage * totalPages,
      },
      keywords,
      performanceData: {
        previousSEOScore,
        currentSEOScore,
        projectedSEOScore: roiMetrics.optimizationScore.projectedScore,
        trafficIncrease: roiMetrics.exposureValue.estimatedMonthlySearches,
        rankingImprovement: roiMetrics.optimizationScore.percentageIncrease,
      },
    };
  }

  static generateReportSections(data: ExecutiveReportData): ReportSection[] {
    const sections: ReportSection[] = [];

    // Executive Summary
    sections.push({
      title: 'Rezumat Executiv',
      content: this.generateExecutiveSummary(data),
      type: 'summary',
    });

    // Trial Performance
    sections.push({
      title: 'Performanța Trial-ului',
      content: this.generateTrialPerformance(data),
      type: 'metrics',
      data: data.trialData,
    });

    // Financial Impact
    sections.push({
      title: 'Impact Financiar',
      content: this.generateFinancialImpact(data),
      type: 'metrics',
      data: data.roiMetrics,
    });

    // Before vs After Changes
    sections.push({
      title: 'Modificări Implementate (Before vs After)',
      content: this.generateChangesList(data.appliedChanges),
      type: 'comparison',
      data: data.appliedChanges,
    });

    // SEO Performance
    sections.push({
      title: 'Performanța SEO',
      content: this.generateSEOPerformance(data),
      type: 'metrics',
      data: data.performanceData,
    });

    // Future Potential
    sections.push({
      title: 'Potențial de Viitor',
      content: this.generateFuturePotential(data),
      type: 'projection',
      data: data.siteAnalysis,
    });

    // Keywords Analysis
    sections.push({
      title: 'Analiza Cuvintelor Cheie',
      content: this.generateKeywordsAnalysis(data.keywords),
      type: 'list',
      data: data.keywords,
    });

    // Recommendations
    sections.push({
      title: 'Recomandări',
      content: this.generateRecommendations(data),
      type: 'summary',
    });

    return sections;
  }

  private static generateExecutiveSummary(data: ExecutiveReportData): string {
    const { trialData, roiMetrics, performanceData } = data;
    
    return `
În perioada trial-ului OptiRO.ai (${this.formatDate(trialData.startDate)} - ${this.formatDate(trialData.endDate)}),
ați obținut rezultate remarcabile prin optimizarea a ${trialData.pagesModified} pagini:

✅ **Economii Directe**: ${this.formatCurrency(roiMetrics.savings.totalSavings)}
✅ **Expunere Lunară**: ${this.formatCurrency(roiMetrics.exposureValue.monthlyExposureValue)}
✅ **Timp Economisit**: ${this.formatTime(roiMetrics.timeMetrics.manualTimeHours)}
✅ **Creștere Scor SEO**: +${performanceData.rankingImprovement.toFixed(1)}%

Aceste rezultate demonstrează potențialul uriaș al optimizării AI pentru afacerea dumneavoastră.
    `.trim();
  }

  private static generateTrialPerformance(data: ExecutiveReportData): string {
    const { trialData } = data;
    
    return `
**Durata Trial**: ${trialData.daysUsed} zile
**Plan**: ${trialData.planType.toUpperCase()}
**Pagini Modificate**: ${trialData.pagesModified}/${trialData.maxPagesAllowed}
**Rată Utilizare**: ${((trialData.pagesModified / trialData.maxPagesAllowed) * 100).toFixed(1)}%

**Eficiența Trial-ului**:
- Fiecare pagină optimizată a generat o valoare de ${this.formatCurrency(data.roiMetrics.savings.totalSavings / trialData.pagesModified)}
- ROI estimat: ${this.calculateROI(data.roiMetrics)}x
    `.trim();
  }

  private static generateFinancialImpact(data: ExecutiveReportData): string {
    const { roiMetrics } = data;
    
    return `
**Economii Directe**:
- Total economisit: ${this.formatCurrency(roiMetrics.savings.totalSavings)}
- Ore economisite: ${roiMetrics.savings.hoursSaved} ore
- Tarif mediu economisit: ${this.formatCurrency(roiMetrics.savings.hourlyRate)}/oră

**Valoare Expunere**:
- Expunere lunară: ${this.formatCurrency(roiMetrics.exposureValue.monthlyExposureValue)}
- Expunere anuală: ${this.formatCurrency(roiMetrics.exposureValue.yearlyExposureValue)}
- Cuvinte cheie targetate: ${roiMetrics.exposureValue.keywordVolume}

**Valoare Totală Anuală**: ${this.formatCurrency(roiMetrics.savings.totalSavings * 12 + roiMetrics.exposureValue.yearlyExposureValue)}
    `.trim();
  }

  private static generateChangesList(changes: PendingChange[]): string {
    if (changes.length === 0) {
      return 'Nu există modificări aplicate în perioada trial-ului.';
    }

    let content = '';
    changes.forEach((change, index) => {
      content += `
**${index + 1}. ${change.pageUrl}**
- **Tip**: ${this.getChangeTypeLabel(change.type)}
- **Nivel**: ${this.getChangeLevelLabel(change.level)}
- **Înainte**: ${change.beforeContent || 'N/A'}
- **După**: ${change.afterContent || 'N/A'}
- **Data**: ${new Date().toLocaleDateString('ro-RO')}
      `.trim();
      content += '\n\n';
    });

    return content;
  }

  private static generateSEOPerformance(data: ExecutiveReportData): string {
    const { performanceData } = data;
    
    return `
**Evoluția Scorului SEO**:
- Scor inițial: ${performanceData.previousSEOScore}/100
- Scor curent: ${performanceData.currentSEOScore}/100
- Scor proiectat: ${performanceData.projectedSEOScore}/100
- Creștere procentuală: +${performanceData.rankingImprovement.toFixed(1)}%

**Impact Trafic**:
- Creștere estimată trafic: ${performanceData.trafficIncrease.toLocaleString()} vizitatori/lună
- Poziții mai bune în ranking: +${(performanceData.rankingImprovement * 2).toFixed(0)} poziții medii
    `.trim();
  }

  private static generateFuturePotential(data: ExecutiveReportData): string {
    const { siteAnalysis, roiMetrics } = data;
    
    const currentROI = roiMetrics.savings.totalSavings + roiMetrics.exposureValue.monthlyExposureValue;
    const projectedROI = siteAnalysis.estimatedTotalSavings + siteAnalysis.estimatedTotalExposure;
    const multiplier = projectedROI / currentROI;

    return `
**Analiza Site-ului**:
- Total pagini site: ${siteAnalysis.totalPages}
- Pagini optimizate: ${siteAnalysis.optimizedPages}
- Pagini rămase: ${siteAnalysis.pagesRemaining}
- Progres optimizare: ${((siteAnalysis.optimizedPages / siteAnalysis.totalPages) * 100).toFixed(1)}%

**Potențial Complet**:
- Economii totale estimate: ${this.formatCurrency(siteAnalysis.estimatedTotalSavings)}
- Expunere totală estimate: ${this.formatCurrency(siteAnalysis.estimatedTotalExposure)}
- Valoare totală anuală: ${this.formatCurrency(siteAnalysis.estimatedTotalSavings * 12 + siteAnalysis.estimatedTotalExposure * 12)}

**Multiplier ROI**: ${multiplier.toFixed(1)}x valoarea actuală prin optimizarea completă

**Recomandare**: Pentru a debloca acest potențial, treceți la planul Pro.
    `.trim();
  }

  private static generateKeywordsAnalysis(keywords: KeywordData[]): string {
    if (keywords.length === 0) {
      return 'Nu au fost identificate cuvinte cheie în perioada trial-ului.';
    }

    let content = `**Total Cuvinte Cheie**: ${keywords.length}\n\n`;
    
    const googleKeywords = keywords.filter(k => k.source === 'google');
    const aiKeywords = keywords.filter(k => k.source === 'ai_search');
    
    content += `**Distribuție Sursă**:\n`;
    content += `- Google: ${googleKeywords.length} cuvinte cheie\n`;
    content += `- AI Search: ${aiKeywords.length} cuvinte cheie\n\n`;
    
    content += `**Top 10 Cuvinte Cheie**:\n`;
    keywords
      .sort((a, b) => b.monthlyVolume - a.monthlyVolume)
      .slice(0, 10)
      .forEach((keyword, index) => {
        content += `${index + 1}. ${keyword.keyword} (${keyword.monthlyVolume} căutări/lună, CPC: ${keyword.cpc}€)\n`;
      });

    return content;
  }

  private static generateRecommendations(data: ExecutiveReportData): string {
    const { trialData, siteAnalysis, roiMetrics } = data;
    
    let recommendations = `
**Recomandări Strategice**:

1. **Upgrade la Plan Pro** - Ați utilizat ${((trialData.pagesModified / trialData.maxPagesAllowed) * 100).toFixed(1)}% din trial. Pentru a continua optimizarea celor ${siteAnalysis.pagesRemaining} pagini rămase, recomandăm upgrade.

2. **Prioritizare Pagini** - Concentrați-vă pe pagini cu trafic mare pentru impact maxim.

3. **Monitorizare Continuă** - Implementați monitoring lunar pentru a menține performanța.

4. **Conținut Nou** - Creați conținut targetat pentru cuvintele cheie identificate.
    `.trim();

    if (roiMetrics.timeMetrics.timeSavedPercentage > 90) {
      recommendations += `\n\n5. **Eficiență Excelentă** - Ați obținut o eficiență de ${roiMetrics.timeMetrics.timeSavedPercentage.toFixed(1)}% vs munca manuală. Continuați să folosiți OptiRO.ai pentru scale.`;
    }

    return recommendations;
  }

  // Utility methods
  private static formatCurrency(amount: number): string {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  private static formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('ro-RO');
  }

  private static formatTime(hours: number): string {
    if (hours < 1) {
      return `${Math.round(hours * 60)} minute`;
    } else if (hours < 8) {
      return `${hours.toFixed(1)} ore`;
    } else {
      return `${(hours / 8).toFixed(1)} zile`;
    }
  }

  private static getChangeTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      title: 'Titlu',
      description: 'Descriere',
      meta_tag: 'Meta Tag',
      json_ld: 'JSON-LD',
      alt_text: 'Alt Text',
      content_section: 'Secțiune Conținut',
    };
    return labels[type] || type;
  }

  private static getChangeLevelLabel(level: number): string {
    const labels = ['', 'Invisible', 'Additive', 'Full Rewrite'];
    return labels[level] || `Nivel ${level}`;
  }

  private static calculateROI(roiMetrics: ROIMetrics): string {
    const totalValue = roiMetrics.savings.totalSavings + roiMetrics.exposureValue.monthlyExposureValue;
    const investment = roiMetrics.savings.totalSavings * 0.1; // Assume 10% of savings as investment
    return (totalValue / Math.max(investment, 1)).toFixed(1);
  }

  // Generate HTML for PDF export
  static generateHTMLReport(data: ExecutiveReportData): string {
    const sections = this.generateReportSections(data);
    const currentDate = new Date().toLocaleDateString('ro-RO');
    
    let html = `
<!DOCTYPE html>
<html lang="ro">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Raport de Performanță Trial - OptiRO.ai</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; color: #333; }
        .header { text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
        .logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
        .title { font-size: 28px; font-weight: bold; margin-bottom: 10px; }
        .subtitle { font-size: 16px; color: #666; }
        .section { margin-bottom: 30px; }
        .section-title { font-size: 20px; font-weight: bold; color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 5px; margin-bottom: 15px; }
        .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 15px 0; }
        .metric-card { background: #f8fafc; padding: 15px; border-radius: 8px; border-left: 4px solid #2563eb; }
        .metric-value { font-size: 24px; font-weight: bold; color: #2563eb; }
        .metric-label { font-size: 14px; color: #666; }
        .change-item { background: #fef3c7; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #f59e0b; }
        .before-after { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0; }
        .before, .after { padding: 10px; border-radius: 4px; }
        .before { background: #fee2e2; }
        .after { background: #dcfce7; }
        .footer { margin-top: 50px; padding-top: 20px; border-top: 2px solid #e5e7eb; text-align: center; }
        .upgrade-section { background: linear-gradient(135deg, #2563eb, #1e40af); color: white; padding: 30px; border-radius: 12px; text-align: center; margin: 30px 0; }
        .qr-code { width: 150px; height: 150px; background: white; margin: 20px auto; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #333; }
        @media print { body { margin: 20px; } }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">OptiRO.ai</div>
        <div class="title">Raport de Performanță Trial</div>
        <div class="subtitle">Generat la data de ${currentDate}</div>
    </div>
    `;

    sections.forEach(section => {
      html += `
    <div class="section">
        <div class="section-title">${section.title}</div>
        <div>${this.formatContentForHTML(section.content, section.type, section.data)}</div>
    </div>
      `;
    });

    html += `
    <div class="upgrade-section">
        <h2 style="margin-bottom: 15px;">🚀 Deblochează Întregul Potențial</h2>
        <p style="margin-bottom: 20px;">Pentru a continua optimizarea și a obține rezultate și mai bune, upgrade la planul Pro!</p>
        <div class="qr-code">
            Scanează pentru upgrade<br>
            ${this.UPGRADE_URL}
        </div>
        <p style="margin-top: 20px; font-size: 14px;">Sau vizitează: <a href="${this.UPGRADE_URL}" style="color: #fbbf24;">${this.UPGRADE_URL}</a></p>
    </div>

    <div class="footer">
        <p><strong>OptiRO.ai</strong> - Optimizare SEO Inteligentă</p>
        <p>${this.COMPANY_INFO.website} | ${this.COMPANY_INFO.email} | ${this.COMPANY_INFO.phone}</p>
    </div>
</body>
</html>
    `;

    return html;
  }

  private static formatContentForHTML(content: string, type: string, data?: any): string {
    if (type === 'metrics' && data) {
      // Format metrics as cards
      let html = '<div class="metrics-grid">';
      
      if (data.savings) {
        html += `
          <div class="metric-card">
            <div class="metric-value">${this.formatCurrency(data.savings.totalSavings)}</div>
            <div class="metric-label">Economii Totale</div>
          </div>
        `;
      }
      
      if (data.exposureValue) {
        html += `
          <div class="metric-card">
            <div class="metric-value">${this.formatCurrency(data.exposureValue.monthlyExposureValue)}/lună</div>
            <div class="metric-label">Expunere Lunară</div>
          </div>
        `;
      }
      
      if (data.timeMetrics) {
        html += `
          <div class="metric-card">
            <div class="metric-value">${this.formatTime(data.timeMetrics.manualTimeHours)}</div>
            <div class="metric-label">Timp Economisit</div>
          </div>
        `;
      }
      
      html += '</div>';
      return html + `<div style="margin-top: 15px;">${content.replace(/\*\*/g, '<strong>').replace(/\*/g, '').replace(/\n/g, '<br>')}</div>`;
    }
    
    if (type === 'comparison' && data) {
      // Format before/after changes
      let html = '';
      data.forEach((change: PendingChange, index: number) => {
        html += `
          <div class="change-item">
            <strong>${index + 1}. ${change.pageUrl}</strong><br>
            <small>Tip: ${this.getChangeTypeLabel(change.type)} | Nivel: ${this.getChangeLevelLabel(change.level)}</small>
            ${change.beforeContent && change.afterContent ? `
              <div class="before-after">
                <div class="before">
                  <strong>Înainte:</strong><br>
                  ${change.beforeContent}
                </div>
                <div class="after">
                  <strong>După:</strong><br>
                  ${change.afterContent}
                </div>
              </div>
            ` : ''}
          </div>
        `;
      });
      return html;
    }
    
    // Default formatting
    return content.replace(/\*\*/g, '<strong>').replace(/\*/g, '').replace(/\n/g, '<br>');
  }

  // Export to PDF functionality
  static async exportToPDF(data: ExecutiveReportData): Promise<void> {
    const html = this.generateHTMLReport(data);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      
      // Wait for content to load, then trigger print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 500);
      };
    } else {
      // Fallback: download as HTML file
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `OptiRO-Trial-Report-${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }
}
