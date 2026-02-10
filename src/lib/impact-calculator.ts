import { PendingChange } from './OptimizationEngine';

export interface DetailedImpactMetrics {
  seoScoreIncrease: number;
  trafficEstimate: {
    percentage: number;
    monthlyVisitors: number;
    revenueImpact: number;
  };
  rankingImprovement: {
    averagePositions: number;
    top10Keywords: number;
    featuredSnippets: number;
  };
  technicalSEO: {
    pageSpeedScore: number;
    mobileUsability: number;
    coreWebVitals: number;
  };
  contentMetrics: {
    readabilityScore: number;
    keywordDensity: number;
    contentLength: number;
  };
  competitiveAdvantage: {
    outrankCompetitors: number;
    marketShareGain: number;
    brandVisibility: number;
  };
}

export interface ChangeWeight {
  type: PendingChange['type'];
  level: 1 | 2 | 3;
  baseScore: number;
  riskFactor: number;
  timeToImplement: number;
  expectedImpact: 'low' | 'medium' | 'high';
}

export class ImpactCalculator {
  private static readonly CHANGE_WEIGHTS: Record<string, ChangeWeight> = {
    'title_1': { type: 'title', level: 3, baseScore: 35, riskFactor: 0.8, timeToImplement: 2, expectedImpact: 'high' },
    'description_1': { type: 'description', level: 3, baseScore: 25, riskFactor: 0.6, timeToImplement: 1, expectedImpact: 'high' },
    'meta_tag_1': { type: 'meta_tag', level: 1, baseScore: 15, riskFactor: 0.1, timeToImplement: 0.5, expectedImpact: 'medium' },
    'json_ld_1': { type: 'json_ld', level: 1, baseScore: 20, riskFactor: 0.2, timeToImplement: 1, expectedImpact: 'high' },
    'alt_text_1': { type: 'alt_text', level: 1, baseScore: 10, riskFactor: 0.1, timeToImplement: 0.5, expectedImpact: 'low' },
    'content_section_2': { type: 'content_section', level: 2, baseScore: 30, riskFactor: 0.4, timeToImplement: 3, expectedImpact: 'high' },
    'content_section_3': { type: 'content_section', level: 3, baseScore: 40, riskFactor: 0.7, timeToImplement: 5, expectedImpact: 'high' },
  };

  private static readonly INDUSTRY_BENCHMARKS = {
    averageSEOScore: 65,
    averageTrafficGrowth: 15,
    averageConversionRate: 2.4,
    averageBounceRate: 45,
  };

  static calculateDetailedImpact(
    changes: PendingChange[],
    currentSEOScore: number = 50,
    monthlyTraffic: number = 1000,
    conversionRate: number = 2.0
  ): DetailedImpactMetrics {
    let totalSEOScore = 0;
    let totalTrafficImpact = 0;
    let totalTechnicalImpact = 0;
    let totalContentImpact = 0;
    let totalCompetitiveImpact = 0;

    const changesByType = this.groupChangesByType(changes);
    const highImpactChanges = changes.filter(c => 
      this.getChangeWeight(c).expectedImpact === 'high'
    ).length;

    // Calculate SEO Score Impact
    changes.forEach(change => {
      const weight = this.getChangeWeight(change);
      const adjustedScore = weight.baseScore * (1 - weight.riskFactor);
      totalSEOScore += adjustedScore;
    });

    // Cap at reasonable maximum
    const seoScoreIncrease = Math.min(totalSEOScore, 95 - currentSEOScore);

    // Calculate Traffic Impact
    const trafficMultiplier = 1 + (seoScoreIncrease / 100);
    const trafficPercentageIncrease = Math.round((trafficMultiplier - 1) * 100);
    const estimatedMonthlyVisitors = Math.round(monthlyTraffic * trafficMultiplier);
    const revenueImpact = Math.round(
      (estimatedMonthlyVisitors - monthlyTraffic) * conversionRate * 100 // Assuming $100 per conversion
    );

    // Calculate Ranking Improvement
    const rankingImprovement = this.calculateRankingImpact(changes, seoScoreIncrease);

    // Calculate Technical SEO Impact
    const technicalSEO = this.calculateTechnicalSEOImpact(changesByType);

    // Calculate Content Metrics
    const contentMetrics = this.calculateContentMetrics(changesByType);

    // Calculate Competitive Advantage
    const competitiveAdvantage = this.calculateCompetitiveAdvantage(
      changes, 
      highImpactChanges, 
      seoScoreIncrease
    );

    return {
      seoScoreIncrease,
      trafficEstimate: {
        percentage: trafficPercentageIncrease,
        monthlyVisitors: estimatedMonthlyVisitors,
        revenueImpact
      },
      rankingImprovement,
      technicalSEO,
      contentMetrics,
      competitiveAdvantage
    };
  }

  private static getChangeWeight(change: PendingChange): ChangeWeight {
    const key = `${change.type}_${change.level}`;
    return this.CHANGE_WEIGHTS[key] || {
      type: change.type,
      level: change.level,
      baseScore: 10,
      riskFactor: 0.5,
      timeToImplement: 2,
      expectedImpact: 'medium'
    };
  }

  private static groupChangesByType(changes: PendingChange[]): Record<string, PendingChange[]> {
    return changes.reduce((groups, change) => {
      const key = change.type;
      if (!groups[key]) groups[key] = [];
      groups[key].push(change);
      return groups;
    }, {} as Record<string, PendingChange[]>);
  }

  private static calculateRankingImpact(
    changes: PendingChange[], 
    seoScoreIncrease: number
  ): DetailedImpactMetrics['rankingImprovement'] {
    const hasTitleChanges = changes.some(c => c.type === 'title');
    const hasMetaChanges = changes.some(c => c.type === 'meta_tag' || c.type === 'description');
    const hasStructuredData = changes.some(c => c.type === 'json_ld');
    const hasContentChanges = changes.some(c => c.type === 'content_section');

    let averagePositions = Math.floor(seoScoreIncrease / 20); // Rough estimate
    let top10Keywords = 0;
    let featuredSnippets = 0;

    if (hasTitleChanges) averagePositions += 1;
    if (hasMetaChanges) averagePositions += 1;
    if (hasStructuredData) {
      averagePositions += 2;
      featuredSnippets += Math.floor(seoScoreIncrease / 30);
    }
    if (hasContentChanges) {
      averagePositions += 2;
      top10Keywords += Math.floor(seoScoreIncrease / 25);
    }

    return {
      averagePositions: Math.min(averagePositions, 10),
      top10Keywords: Math.min(top10Keywords, 50),
      featuredSnippets: Math.min(featuredSnippets, 10)
    };
  }

  private static calculateTechnicalSEOImpact(
    changesByType: Record<string, PendingChange[]>
  ): DetailedImpactMetrics['technicalSEO'] {
    let pageSpeedScore = 0;
    let mobileUsability = 0;
    let coreWebVitals = 0;

    // JSON-LD improves technical SEO
    if (changesByType['json_ld']) {
      pageSpeedScore += 10;
      mobileUsability += 5;
      coreWebVitals += 15;
    }

    // Alt text improves accessibility and mobile usability
    if (changesByType['alt_text']) {
      mobileUsability += 10;
      coreWebVitals += 5;
    }

    // Meta tags improve technical metrics
    if (changesByType['meta_tag']) {
      pageSpeedScore += 5;
      coreWebVitals += 10;
    }

    return {
      pageSpeedScore: Math.min(pageSpeedScore, 30),
      mobileUsability: Math.min(mobileUsability, 25),
      coreWebVitals: Math.min(coreWebVitals, 35)
    };
  }

  private static calculateContentMetrics(
    changesByType: Record<string, PendingChange[]>
  ): DetailedImpactMetrics['contentMetrics'] {
    let readabilityScore = 0;
    let keywordDensity = 0;
    let contentLength = 0;

    // Content sections significantly improve content metrics
    if (changesByType['content_section']) {
      readabilityScore += 25;
      keywordDensity += 20;
      contentLength += changesByType['content_section'].length * 200; // Estimate 200 words per section
    }

    // Title and description improve keyword optimization
    if (changesByType['title'] || changesByType['description']) {
      keywordDensity += 15;
      readabilityScore += 10;
    }

    return {
      readabilityScore: Math.min(readabilityScore, 40),
      keywordDensity: Math.min(keywordDensity, 35),
      contentLength: Math.min(contentLength, 1000)
    };
  }

  private static calculateCompetitiveAdvantage(
    changes: PendingChange[],
    highImpactChanges: number,
    seoScoreIncrease: number
  ): DetailedImpactMetrics['competitiveAdvantage'] {
    const totalChanges = changes.length;
    const highImpactRatio = highImpactChanges / totalChanges;

    // Estimate competitive advantage based on change quality and quantity
    const outrankCompetitors = Math.floor(seoScoreIncrease / 15);
    const marketShareGain = Math.round((seoScoreIncrease / 100) * 5); // 5% market share per 100 SEO points
    const brandVisibility = Math.min(highImpactChanges * 10 + (totalChanges - highImpactChanges) * 5, 100);

    return {
      outrankCompetitors: Math.min(outrankCompetitors, 20),
      marketShareGain: Math.min(marketShareGain, 15),
      brandVisibility
    };
  }

  // Quick calculation for simple displays
  static calculateQuickImpact(changes: PendingChange[]): {
    percentage: number;
    estimatedTrafficIncrease: string;
    timeToComplete: number;
    riskLevel: 'low' | 'medium' | 'high';
  } {
    let totalScore = 0;
    let totalTime = 0;
    let totalRisk = 0;

    changes.forEach(change => {
      const weight = this.getChangeWeight(change);
      totalScore += weight.baseScore;
      totalTime += weight.timeToImplement;
      totalRisk += weight.riskFactor;
    });

    const averageRisk = totalRisk / changes.length;
    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (averageRisk > 0.6) riskLevel = 'high';
    else if (averageRisk > 0.3) riskLevel = 'medium';

    const percentage = Math.min(totalScore, 95);
    const estimatedTrafficIncrease = `+${Math.round(percentage * 1.2)}%`;

    return {
      percentage,
      estimatedTrafficIncrease,
      timeToComplete: totalTime,
      riskLevel
    };
  }

  // Generate actionable recommendations
  static generateRecommendations(
    changes: PendingChange[],
    currentScore: number
  ): string[] {
    const recommendations: string[] = [];
    const changesByType = this.groupChangesByType(changes);

    if (changesByType['title']?.length > 0) {
      recommendations.push('Optimizările titlurilor vor avea cel mai mare impact asupra CTR-ului');
    }

    if (changesByType['json_ld']?.length > 0) {
      recommendations.push('Structured data va îmbunătăți vizibilitatea în search results cu rich snippets');
    }

    if (changesByType['content_section']?.length > 2) {
      recommendations.push('Adăugarea de conținut nou va crește autoritatea paginii și relevanța');
    }

    if (currentScore < 60 && changes.length > 5) {
      recommendations.push('Prioritizează modificările de nivel 1 (Invisible) pentru rezultate rapide');
    }

    const highRiskChanges = changes.filter(c => this.getChangeWeight(c).riskFactor > 0.6);
    if (highRiskChanges.length > 0) {
      recommendations.push('Atenție la modificările de nivel 3 - au risc ridicat dar impact maxim');
    }

    return recommendations;
  }
}
