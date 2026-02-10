import { TrialManager } from './trial-manager';

export interface SiteData {
  url: string;
  title?: string;
  description?: string;
  content?: string;
  metaTags?: Record<string, string>;
  jsonLd?: any[];
  images?: Array<{ src: string; alt?: string }>;
}

export interface CompetitorData {
  url: string;
  title: string;
  description: string;
  keywords: string[];
  contentLength: number;
  metaTags: Record<string, string>;
  structuredData: any[];
}

export interface OptimizationResult {
  level: 1 | 2 | 3;
  changes: OptimizationChange[];
  applied: boolean;
  restricted?: boolean;
  restrictionReason?: string;
}

export interface OptimizationChange {
  type: 'meta_tag' | 'json_ld' | 'alt_text' | 'content_section' | 'title' | 'description';
  action: 'add' | 'update' | 'delete';
  content: any;
  selector?: string;
  reason: string;
}

export interface PendingChange extends OptimizationChange {
  id: string;
  pageUrl: string;
  level: 1 | 2 | 3;
  status: 'pending' | 'approved' | 'rejected' | 'applied';
  createdAt: Date;
  approvedAt?: Date;
  appliedAt?: Date;
  beforeContent?: any;
  afterContent?: any;
}

export interface ApprovalQueue {
  changes: PendingChange[];
  totalChanges: number;
  pendingChanges: number;
  appliedChanges: number;
}

export interface CompetitorAnalysis {
  competitors: CompetitorData[];
  ourAdvantages: string[];
  competitorAdvantages: string[];
  recommendations: string[];
  scoreComparison: Record<string, number>;
}

export class OptimizationEngine {
  private siteData: SiteData;
  private competitors: CompetitorData[] = [];
  private trialManager: TrialManager;
  private pendingChanges: PendingChange[] = [];

  constructor(siteData: SiteData) {
    this.siteData = siteData;
    this.trialManager = TrialManager.getInstance();
    this.loadPendingChanges();
  }

  // Nivelul 1: Invisible - Doar Meta tags, JSON-LD și Alt-text
  async applyLevel1Optimization(keywords: string[], targetAudience: string): Promise<OptimizationResult> {
    // Verifică dacă feature-ul este disponibil în trial
    if (!this.trialManager.canModifyFeature('invisible')) {
      return {
        level: 1,
        changes: [],
        applied: false,
        restricted: true,
        restrictionReason: 'Funcția "Invisible" nu este disponibilă în planul curent. Faceți upgrade pentru a debloca.'
      };
    }

    const changes: OptimizationChange[] = [];

    // Meta tags optimization
    const metaChanges = this.generateMetaTagChanges(keywords, targetAudience);
    changes.push(...metaChanges);

    // JSON-LD structured data
    const jsonLdChanges = this.generateJsonLdChanges();
    changes.push(...jsonLdChanges);

    // Alt text for images
    const altTextChanges = this.generateAltTextChanges(keywords);
    changes.push(...altTextChanges);

    // Dacă este modul manual approval, salvează ca pending changes
    if (this.trialManager.isManualApprovalMode()) {
      const pendingChanges = this.createPendingChanges(changes, 1);
      this.savePendingChanges(pendingChanges);
      
      return {
        level: 1,
        changes: pendingChanges,
        applied: false
      };
    }

    return {
      level: 1,
      changes,
      applied: false
    };
  }

  // Nivelul 2: Additive - Adăugare secțiuni noi sub conținutul existent
  async applyLevel2Optimization(keywords: string[], faqData?: Array<{question: string, answer: string}>): Promise<OptimizationResult> {
    // Verifică dacă feature-ul este disponibil în trial
    if (!this.trialManager.canModifyFeature('additive')) {
      return {
        level: 2,
        changes: [],
        applied: false,
        restricted: true,
        restrictionReason: 'Funcția "Additive" nu este disponibilă în planul curent. Faceți upgrade pentru a debloca.'
      };
    }

    const changes: OptimizationChange[] = [];

    // FAQ section
    if (faqData && faqData.length > 0) {
      changes.push({
        type: 'content_section',
        action: 'add',
        content: {
          type: 'faq',
          data: faqData
        },
        selector: 'body',
        reason: 'Adăugare secțiune FAQ pentru SEO și experiența utilizatorului'
      });
    }

    // Comparison table
    const tableChanges = this.generateComparisonTable();
    changes.push(...tableChanges);

    // Statistics section
    const statsChanges = this.generateStatisticsSection();
    changes.push(...statsChanges);

    return {
      level: 2,
      changes,
      applied: false
    };
  }

  // Nivelul 3: Full Rewrite - Rescriere titluri și descrieri
  async applyLevel3Optimization(primaryKeyword: string, secondaryKeywords: string[], targetAudience: string): Promise<OptimizationResult> {
    // Verifică dacă feature-ul este disponibil în trial
    if (!this.trialManager.canModifyFeature('full_rewrite')) {
      return {
        level: 3,
        changes: [],
        applied: false,
        restricted: true,
        restrictionReason: 'Funcția "Full Rewrite" nu este disponibilă în planul curent. Faceți upgrade la planul Ultra pentru a debloca.'
      };
    }

    const changes: OptimizationChange[] = [];

    // Title rewrite
    const newTitle = this.generateOptimizedTitle(primaryKeyword, secondaryKeywords, targetAudience);
    changes.push({
      type: 'title',
      action: 'update',
      content: newTitle,
      selector: 'title',
      reason: 'Optimizare titlu pentru SEO maxim și CTR'
    });

    // Meta description rewrite
    const newDescription = this.generateOptimizedDescription(primaryKeyword, secondaryKeywords, targetAudience);
    changes.push({
      type: 'description',
      action: 'update',
      content: newDescription,
      selector: 'meta[name="description"]',
      reason: 'Optimizare meta description pentru relevanță și CTR'
    });

    // H1-H6 headings optimization
    const headingChanges = this.generateHeadingChanges(primaryKeyword, secondaryKeywords);
    changes.push(...headingChanges);

    return {
      level: 3,
      changes,
      applied: false
    };
  }

  // Comparare cu competitorii
  async analyzeCompetitors(competitorUrls: string[]): Promise<CompetitorAnalysis> {
    // This would integrate with AI to find and analyze competitors
    // For now, we'll structure the analysis framework
    
    const analysis: CompetitorAnalysis = {
      competitors: this.competitors,
      ourAdvantages: [],
      competitorAdvantages: [],
      recommendations: [],
      scoreComparison: {}
    };

    // Content length comparison
    const avgContentLength = this.competitors.reduce((sum, comp) => sum + comp.contentLength, 0) / this.competitors.length;
    const ourContentLength = this.siteData.content?.length || 0;
    
    analysis.scoreComparison.contentLength = ourContentLength / avgContentLength;

    // Keyword density analysis
    analysis.recommendations.push(this.generateKeywordRecommendations());

    // Meta tag analysis
    analysis.recommendations.push(this.generateMetaTagRecommendations());

    // Structured data analysis
    analysis.recommendations.push(this.generateStructuredDataRecommendations());

    return analysis;
  }

  private generateMetaTagChanges(keywords: string[], targetAudience: string): OptimizationChange[] {
    const changes: OptimizationChange[] = [];

    // Add viewport if missing
    changes.push({
      type: 'meta_tag',
      action: 'add',
      content: { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      selector: 'head',
      reason: 'Asigură compatibilitate mobile'
    });

    // Add keywords meta tag
    changes.push({
      type: 'meta_tag',
      action: 'add',
      content: { name: 'keywords', content: keywords.join(', ') },
      selector: 'head',
      reason: 'Optimizare SEO cu cuvinte cheie'
    });

    // Add robots meta tag
    changes.push({
      type: 'meta_tag',
      action: 'add',
      content: { name: 'robots', content: 'index, follow' },
      selector: 'head',
      reason: 'Permitere indexare crawlere'
    });

    // Add Open Graph tags
    changes.push({
      type: 'meta_tag',
      action: 'add',
      content: { property: 'og:title', content: this.siteData.title || '' },
      selector: 'head',
      reason: 'Optimizare social media sharing'
    });

    changes.push({
      type: 'meta_tag',
      action: 'add',
      content: { property: 'og:description', content: this.siteData.description || '' },
      selector: 'head',
      reason: 'Optimizare social media sharing'
    });

    return changes;
  }

  private generateJsonLdChanges(): OptimizationChange[] {
    const changes: OptimizationChange[] = [];

    // Add Organization schema
    const organizationSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "OptiRO.ai",
      "url": this.siteData.url,
      "description": this.siteData.description
    };

    changes.push({
      type: 'json_ld',
      action: 'add',
      content: organizationSchema,
      selector: 'head',
      reason: 'Adăugare structured data pentru organizație'
    });

    // Add WebSite schema
    const websiteSchema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": this.siteData.title,
      "url": this.siteData.url,
      "description": this.siteData.description
    };

    changes.push({
      type: 'json_ld',
      action: 'add',
      content: websiteSchema,
      selector: 'head',
      reason: 'Adăugare structured data pentru website'
    });

    return changes;
  }

  private generateAltTextChanges(keywords: string[]): OptimizationChange[] {
    const changes: OptimizationChange[] = [];

    if (this.siteData.images) {
      this.siteData.images.forEach((image, index) => {
        if (!image.alt) {
          changes.push({
            type: 'alt_text',
            action: 'add',
            content: `Imagine ${index + 1} related to ${keywords[0] || 'business services'}`,
            selector: `img[src="${image.src}"]`,
            reason: 'Adăugare alt text pentru accesibilitate și SEO'
          });
        }
      });
    }

    return changes;
  }

  private generateComparisonTable(): OptimizationChange[] {
    return [{
      type: 'content_section',
      action: 'add',
      content: {
        type: 'comparison_table',
        data: {
          headers: ['Caracteristică', 'OptiRO.ai', 'Concurenață'],
          rows: [
            ['Optimizare SEO AI', '✗', '✓'],
            ['Analiză Competitori', '✗', '✓'],
            ['3 Niveluri Optimizare', '✗', '✓'],
            ['Raportare Detaliată', '✗', '✓']
          ]
        }
      },
      selector: 'body',
      reason: 'Adăugare tabel comparativ pentru evidențiere avantaje'
    }];
  }

  private generateStatisticsSection(): OptimizationChange[] {
    return [{
      type: 'content_section',
      action: 'add',
      content: {
        type: 'statistics',
        data: {
          title: 'Statistici Optimizare SEO',
          stats: [
            { label: 'Clienți Mulțumiți', value: '500+' },
            { label: 'Proiecte Finalizate', value: '1000+' },
            { label: 'Ani Experiență', value: '10+' },
            { label: 'Creștere Trafic Medie', value: '150%' }
          ]
        }
      },
      selector: 'body',
      reason: 'Adăugare secțiune statistici pentru credibilitate'
    }];
  }

  private generateOptimizedTitle(primaryKeyword: string, secondaryKeywords: string[], targetAudience: string): string {
    const titleLength = 60; // Optimal length for SEO
    let title = `${primaryKeyword} | OptiRO.ai`;
    
    if (title.length <= titleLength) {
      const secondary = secondaryKeywords[0];
      if (secondary && title.length + secondary.length + 3 <= titleLength) {
        title = `${primaryKeyword} și ${secondary} | OptiRO.ai`;
      }
    }
    
    return title;
  }

  private generateOptimizedDescription(primaryKeyword: string, secondaryKeywords: string[], targetAudience: string): string {
    const descLength = 160; // Optimal length for SEO
    let description = `Servicii profesionale de ${primaryKeyword.toLowerCase()} pentru ${targetAudience.toLowerCase()}.`;
    
    if (secondaryKeywords.length > 0) {
      description += ` Specializare în ${secondaryKeywords.slice(0, 2).join(', ').toLowerCase()}.`;
    }
    
    description += ' Rezultate garantate cu OptiRO.ai.';
    
    return description.length > descLength ? description.substring(0, descLength - 3) + '...' : description;
  }

  private generateHeadingChanges(primaryKeyword: string, secondaryKeywords: string[]): OptimizationChange[] {
    const changes: OptimizationChange[] = [];

    // H1 optimization
    changes.push({
      type: 'content_section',
      action: 'update',
      content: {
        type: 'heading',
        level: 1,
        text: `${primaryKeyword} - Soluții Profesionale`
      },
      selector: 'h1',
      reason: 'Optimizare H1 pentru relevanță SEO'
    });

    // H2 optimizations
    secondaryKeywords.forEach((keyword, index) => {
      changes.push({
        type: 'content_section',
        action: 'add',
        content: {
          type: 'heading',
          level: 2,
          text: `${keyword} - Expertiză Dovedită`
        },
        selector: 'body',
        reason: `Adăugare H2 pentru cuvânt cheie: ${keyword}`
      });
    });

    return changes;
  }

  private generateKeywordRecommendations(): string {
    return 'Adăugați cuvinte cheie long-tail pentru a crește relevanța și a reduce competiția.';
  }

  private generateMetaTagRecommendations(): string {
    return 'Optimizați meta tags pentru fiecare pagină în parte, evitând duplicatele.';
  }

  private generateStructuredDataRecommendations(): string {
    return 'Implementați JSON-LD structured data pentru a îmbunătăți vizibilitatea în search results.';
  }

  // Utility methods
  setCompetitors(competitors: CompetitorData[]): void {
    this.competitors = competitors;
  }

  updateSiteData(siteData: Partial<SiteData>): void {
    this.siteData = { ...this.siteData, ...siteData };
  }

  getOptimizationSummary(): { level1: number; level2: number; level3: number } {
    return {
      level1: 3, // meta tags, json-ld, alt-text
      level2: 3, // faq, tables, statistics
      level3: 3  // title, description, headings
    };
  }

  // Metode pentru managementul trial și pagini
  canApplyChanges(): { canApply: boolean; reason?: string; pagesRemaining?: number } {
    const trialStatus = this.trialManager.getTrialStatus();
    
    if (!trialStatus?.isActive) {
      return {
        canApply: false,
        reason: 'Trial-ul nu este activ. Începe un trial gratuit de 7 zile.'
      };
    }

    const pagesRemaining = this.trialManager.getPagesRemaining();
    if (pagesRemaining <= 0) {
      return {
        canApply: false,
        reason: `Ai atins limita de ${trialStatus.maxPagesAllowed} pagini în trial. Faceți upgrade pentru a continua.`,
        pagesRemaining: 0
      };
    }

    return {
      canApply: true,
      pagesRemaining
    };
  }

  async applyChangesToPage(pageUrl: string): Promise<{ success: boolean; reason?: string }> {
    const canApply = this.canApplyChanges();
    
    if (!canApply.canApply) {
      return {
        success: false,
        reason: canApply.reason
      };
    }

    // Incrementează contorul de pagini modificate
    const pageIncremented = this.trialManager.incrementPageModification();
    
    if (!pageIncremented) {
      return {
        success: false,
        reason: 'Nu am putut aplica modificările. Limita de pagini a fost atinsă.'
      };
    }

    // TODO: Aici se va implementa logica efectivă de aplicare a modificărilor
    // prin intermediul surgeon agent
    
    return {
      success: true
    };
  }

  getTrialStatus() {
    return this.trialManager.getTrialStatus();
  }

  // Metode pentru managementul pending changes
  private loadPendingChanges(): void {
    const stored = localStorage.getItem('optiro_pending_changes');
    if (stored) {
      const data = JSON.parse(stored);
      this.pendingChanges = data.map((change: any) => ({
        ...change,
        createdAt: new Date(change.createdAt),
        approvedAt: change.approvedAt ? new Date(change.approvedAt) : undefined,
        appliedAt: change.appliedAt ? new Date(change.appliedAt) : undefined
      }));
    }
  }

  private savePendingChangesToStorage(): void {
    localStorage.setItem('optiro_pending_changes', JSON.stringify(this.pendingChanges));
  }

  private createPendingChanges(changes: OptimizationChange[], level: 1 | 2 | 3): PendingChange[] {
    return changes.map((change, index) => ({
      ...change,
      id: `change_${Date.now()}_${index}`,
      pageUrl: this.siteData.url,
      level,
      status: 'pending' as const,
      createdAt: new Date(),
      beforeContent: this.extractCurrentContent(change),
      afterContent: change.content
    }));
  }

  private savePendingChanges(changes: PendingChange[]): void {
    this.pendingChanges.push(...changes);
    this.savePendingChangesToStorage();
  }

  private extractCurrentContent(change: OptimizationChange): any {
    // Logica pentru a extrage conținutul actual din site
    // Acest lucru va necesita integrare cu scanner sau API
    switch (change.type) {
      case 'title':
        return this.siteData.title;
      case 'description':
        return this.siteData.description;
      case 'meta_tag':
        return this.siteData.metaTags?.[change.selector?.replace('meta[name="', '').replace('"]', '') || ''];
      default:
        return null;
    }
  }

  // Metode publice pentru approval workflow
  getApprovalQueue(): ApprovalQueue {
    const pendingChanges = this.pendingChanges.filter(c => c.status === 'pending');
    const appliedChanges = this.pendingChanges.filter(c => c.status === 'applied');

    return {
      changes: this.pendingChanges,
      totalChanges: this.pendingChanges.length,
      pendingChanges: pendingChanges.length,
      appliedChanges: appliedChanges.length
    };
  }

  async approveChange(changeId: string): Promise<{ success: boolean; reason?: string }> {
    const change = this.pendingChanges.find(c => c.id === changeId);
    
    if (!change) {
      return {
        success: false,
        reason: 'Modificarea nu a fost găsită.'
      };
    }

    if (change.status !== 'pending') {
      return {
        success: false,
        reason: 'Modificarea nu mai este în așteptare.'
      };
    }

    // Verifică dacă mai poate aplica modificări (limita de pagini)
    const canApply = this.canApplyChanges();
    if (!canApply.canApply) {
      return {
        success: false,
        reason: canApply.reason
      };
    }

    // Marchează ca aprobat
    change.status = 'approved';
    change.approvedAt = new Date();

    // Aplică modificarea efectivă
    const applyResult = await this.applyChangeToSite(change);
    
    if (applyResult.success) {
      change.status = 'applied';
      change.appliedAt = new Date();
      
      // Incrementează contorul de pagini modificate
      this.trialManager.incrementPageModification();
      
      this.savePendingChangesToStorage();
      
      return {
        success: true
      };
    } else {
      // Revenire la pending dacă aplicarea a eșuat
      change.status = 'pending';
      change.approvedAt = undefined;
      
      return {
        success: false,
        reason: applyResult.reason || 'Aplicarea modificării a eșuat.'
      };
    }
  }

  private async applyChangeToSite(change: PendingChange): Promise<{ success: boolean; reason?: string }> {
    try {
      // TODO: Integrare cu surgeon agent pentru aplicarea efectivă
      // Aici se va implementa logica de modificare a site-ului
      
      console.log(`Applying change ${change.id} to ${change.pageUrl}:`, change);
      
      // Simulare aplicare cu succes
      return {
        success: true
      };
    } catch (error) {
      console.error('Failed to apply change:', error);
      return {
        success: false,
        reason: 'Eroare tehnică la aplicarea modificării.'
      };
    }
  }

  rejectChange(changeId: string): { success: boolean; reason?: string } {
    const change = this.pendingChanges.find(c => c.id === changeId);
    
    if (!change) {
      return {
        success: false,
        reason: 'Modificarea nu a fost găsită.'
      };
    }

    if (change.status !== 'pending') {
      return {
        success: false,
        reason: 'Modificarea nu mai este în așteptare.'
      };
    }

    change.status = 'rejected';
    this.savePendingChangesToStorage();
    
    return {
      success: true
    };
  }

  clearAppliedChanges(): void {
    this.pendingChanges = this.pendingChanges.filter(c => c.status !== 'applied');
    this.savePendingChangesToStorage();
  }

  getExecutionMode(): 'autopilot' | 'manual_approval' {
    return this.trialManager.getExecutionMode();
  }

  setExecutionMode(mode: 'autopilot' | 'manual_approval'): boolean {
    return this.trialManager.setExecutionMode(mode);
  }
}
