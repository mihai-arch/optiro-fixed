import { PendingChange } from './OptimizationEngine';
import { KeywordData } from './serper-api';
export type { KeywordData };
import { PageSummary } from './scanner';

export interface ROIMetrics {
  savings: {
    hoursSaved: number;
    hourlyRate: number;
    totalSavings: number;
    breakdown: {
      research: number;
      implementation: number;
      testing: number;
      monitoring: number;
    };
  };
  exposureValue: {
    keywordVolume: number;
    estimatedMonthlySearches: number;
    costPerClick: number;
    monthlyExposureValue: number;
    yearlyExposureValue: number;
    aiSearchExposure: number;
  };
  optimizationScore: {
    previousScore: number;
    currentScore: number;
    percentageIncrease: number;
    projectedScore: number;
    scoreByLevel: {
      level1: number;
      level2: number;
      level3: number;
    };
  };
  timeMetrics: {
    manualTimeHours: number;
    aiTimeMinutes: number;
    timeSavedPercentage: number;
    daysSaved: number;
  };
}

export interface ROICalculationParams {
  appliedChanges: PendingChange[];
  pendingChanges: PendingChange[];
  rejectedChanges: PendingChange[];
  previousSEOScore: number;
  currentSEOScore: number;
  keywordsIdentified: KeywordData[];
  hourlyRate?: number;
}

export interface PotentialSavingsParams {
  scannedPages: PageSummary[];
  hourlyRate?: number;
  trialPagesLimit?: number;
}

export interface PotentialSavings {
  totalIssues: number;
  pagesWithIssues: number;
  estimatedHoursToFix: number;
  potentialSavings: number;
  trialSavings: number;
  remainingSavings: number;
  issuesByType: {
    missingTitle: number;
    missingH1: number;
    missingMetaDescription: number;
    missingCanonical: number;
    missingJsonLd: number;
    imageAltIssues: number;
    contentIssues: number;
  };
}

export class ROICalculator {
  private static readonly DEFAULT_HOURLY_RATE = 50; // €
  private static readonly AVERAGE_CPC = 2.5; // €
  private static readonly AI_SEARCH_MULTIPLIER = 1.5; // AI search is 50% more valuable

  // Time estimates in hours for manual work
  private static readonly MANUAL_TIME_ESTIMATES = {
    title: { research: 2, implementation: 1, testing: 0.5, monitoring: 0.5 },
    description: { research: 1.5, implementation: 0.5, testing: 0.5, monitoring: 0.5 },
    meta_tag: { research: 1, implementation: 0.25, testing: 0.25, monitoring: 0.25 },
    json_ld: { research: 3, implementation: 2, testing: 1, monitoring: 1 },
    alt_text: { research: 0.5, implementation: 0.25, testing: 0.25, monitoring: 0.25 },
    content_section: { research: 4, implementation: 3, testing: 1, monitoring: 1 },
  };

  // AI processing time in minutes
  private static readonly AI_TIME_ESTIMATES = {
    title: 5,
    description: 3,
    meta_tag: 2,
    json_ld: 8,
    alt_text: 1,
    content_section: 10,
  };

  static calculateROI(params: ROICalculationParams): ROIMetrics {
    const hourlyRate = params.hourlyRate || this.DEFAULT_HOURLY_RATE;
    
    return {
      savings: this.calculateSavings(params.appliedChanges, hourlyRate),
      exposureValue: this.calculateExposureValue(params.keywordsIdentified),
      optimizationScore: this.calculateOptimizationScore(
        params.previousSEOScore,
        params.currentSEOScore,
        params.appliedChanges,
        params.pendingChanges
      ),
      timeMetrics: this.calculateTimeMetrics(params.appliedChanges),
    };
  }

  private static calculateSavings(appliedChanges: PendingChange[], hourlyRate: number): ROIMetrics['savings'] {
    let totalHours = {
      research: 0,
      implementation: 0,
      testing: 0,
      monitoring: 0,
    };

    appliedChanges.forEach(change => {
      const timeEstimate = this.MANUAL_TIME_ESTIMATES[change.type] || 
        { research: 2, implementation: 1, testing: 0.5, monitoring: 0.5 };
      
      totalHours.research += timeEstimate.research;
      totalHours.implementation += timeEstimate.implementation;
      totalHours.testing += timeEstimate.testing;
      totalHours.monitoring += timeEstimate.monitoring;
    });

    const hoursSaved = Object.values(totalHours).reduce((sum, hours) => sum + hours, 0);
    const totalSavings = hoursSaved * hourlyRate;

    return {
      hoursSaved,
      hourlyRate,
      totalSavings,
      breakdown: totalHours,
    };
  }

  private static calculateExposureValue(keywords: KeywordData[]): ROIMetrics['exposureValue'] {
    const googleKeywords = keywords.filter(k => k.source === 'google');
    const aiSearchKeywords = keywords.filter(k => k.source === 'ai_search');
    
    const totalMonthlyVolume = keywords.reduce((sum, k) => sum + k.monthlyVolume, 0);
    const avgCPC = keywords.length > 0 
      ? keywords.reduce((sum, k) => sum + (k.cpc || this.AVERAGE_CPC), 0) / keywords.length 
      : this.AVERAGE_CPC;

    const monthlyExposureValue = totalMonthlyVolume * avgCPC;
    const yearlyExposureValue = monthlyExposureValue * 12;
    
    // AI search exposure is more valuable
    const aiSearchVolume = aiSearchKeywords.reduce((sum, k) => sum + k.monthlyVolume, 0);
    const aiSearchExposure = aiSearchVolume * avgCPC * this.AI_SEARCH_MULTIPLIER;

    return {
      keywordVolume: keywords.length,
      estimatedMonthlySearches: totalMonthlyVolume,
      costPerClick: avgCPC,
      monthlyExposureValue,
      yearlyExposureValue,
      aiSearchExposure,
    };
  }

  private static calculateOptimizationScore(
    previousScore: number,
    currentScore: number,
    appliedChanges: PendingChange[],
    pendingChanges: PendingChange[]
  ): ROIMetrics['optimizationScore'] {
    // Calculate score contribution by level
    const scoreByLevel = {
      level1: 0,
      level2: 0,
      level3: 0,
    };

    [...appliedChanges, ...pendingChanges].forEach(change => {
      switch (change.level) {
        case 1:
          scoreByLevel.level1 += 5; // Each level 1 change adds 5 points
          break;
        case 2:
          scoreByLevel.level2 += 10; // Each level 2 change adds 10 points
          break;
        case 3:
          scoreByLevel.level3 += 20; // Each level 3 change adds 20 points
          break;
      }
    });

    const totalIncrease = Object.values(scoreByLevel).reduce((sum, score) => sum + score, 0);
    const percentageIncrease = previousScore > 0 ? (totalIncrease / previousScore) * 100 : 0;
    const projectedScore = Math.min(currentScore + totalIncrease, 100);

    return {
      previousScore,
      currentScore,
      percentageIncrease,
      projectedScore,
      scoreByLevel,
    };
  }

  private static calculateTimeMetrics(appliedChanges: PendingChange[]): ROIMetrics['timeMetrics'] {
    let manualTimeHours = 0;
    let aiTimeMinutes = 0;

    appliedChanges.forEach(change => {
      // Manual time
      const manualEstimate = this.MANUAL_TIME_ESTIMATES[change.type] || 
        { research: 2, implementation: 1, testing: 0.5, monitoring: 0.5 };
      manualTimeHours += Object.values(manualEstimate).reduce((sum, hours) => sum + hours, 0);

      // AI time
      aiTimeMinutes += this.AI_TIME_ESTIMATES[change.type] || 5;
    });

    const aiTimeHours = aiTimeMinutes / 60;
    const timeSavedPercentage = manualTimeHours > 0 ? ((manualTimeHours - aiTimeHours) / manualTimeHours) * 100 : 0;
    const daysSaved = (manualTimeHours - aiTimeHours) / 8; // 8 hours workday

    return {
      manualTimeHours,
      aiTimeMinutes,
      timeSavedPercentage,
      daysSaved,
    };
  }

  // Quick calculation for dashboard widgets
  static calculateQuickMetrics(
    appliedChanges: PendingChange[],
    keywordsIdentified: KeywordData[],
    currentSEOScore: number,
    previousSEOScore: number = 50
  ): {
    moneySaved: number;
    exposureValue: number;
    timeSaved: number;
    scoreIncrease: number;
  } {
    const fullROI = this.calculateROI({
      appliedChanges,
      pendingChanges: [],
      rejectedChanges: [],
      previousSEOScore,
      currentSEOScore,
      keywordsIdentified,
    });

    return {
      moneySaved: fullROI.savings.totalSavings,
      exposureValue: fullROI.exposureValue.monthlyExposureValue,
      timeSaved: fullROI.timeMetrics.manualTimeHours,
      scoreIncrease: fullROI.optimizationScore.percentageIncrease,
    };
  }

  static calculateTrialConversionROI(
    appliedChanges: PendingChange[],
    keywordsIdentified: KeywordData[],
    currentSEOScore: number,
    previousSEOScore: number,
    hourlyRate: number = this.DEFAULT_HOURLY_RATE
  ): {
    moneySaved: number;
    timeSaved: number;
    optimizationScore: number;
    projectedMonthlySavings: number;
  } {
    // Calculate time saved using the same logic as calculateROI
    let manualTimeHours = 0;
    let aiTimeMinutes = 0;

    appliedChanges.forEach(change => {
      const timeEstimate = this.MANUAL_TIME_ESTIMATES[change.type] || this.MANUAL_TIME_ESTIMATES.meta_tag;
      manualTimeHours += Object.values(timeEstimate).reduce((sum, time) => sum + time, 0);
      aiTimeMinutes += 5; // AI takes ~5 minutes per change
    });

    const timeSaved = manualTimeHours - (aiTimeMinutes / 60);
    const moneySaved = timeSaved * hourlyRate;
    const optimizationScore = currentSEOScore - previousSEOScore;

    // Calculate projected monthly savings based on keyword data
    let projectedMonthlySavings = 0;
    if (keywordsIdentified.length > 0) {
      const avgMonthlyVolume = keywordsIdentified.reduce((sum, k) => sum + k.monthlyVolume, 0) / keywordsIdentified.length;
      const avgCPC = keywordsIdentified.reduce((sum, k) => sum + k.cpc, 0) / keywordsIdentified.length;
      projectedMonthlySavings = (avgMonthlyVolume * avgCPC * optimizationScore) / 100;
    }

    return {
      moneySaved,
      timeSaved,
      optimizationScore,
      projectedMonthlySavings
    };
  }

  /**
   * Calculează economiile potențiale bazate pe toate paginile scanate
   */
  static calculatePotentialSavings(params: PotentialSavingsParams): PotentialSavings {
    const { scannedPages, hourlyRate = this.DEFAULT_HOURLY_RATE, trialPagesLimit = 3 } = params;
    
    const issuesByType = {
      missingTitle: 0,
      missingH1: 0,
      missingMetaDescription: 0,
      missingCanonical: 0,
      missingJsonLd: 0,
      imageAltIssues: 0,
      contentIssues: 0
    };

    let totalIssues = 0;
    let pagesWithIssues = 0;

    scannedPages.forEach(page => {
      const hasIssues = page.issues.length > 0;
      if (hasIssues) {
        pagesWithIssues++;
        totalIssues += page.issues.length;
      }

      // Count issues by type
      if (!page.title) issuesByType.missingTitle++;
      if (!page.hasH1) issuesByType.missingH1++;
      if (!page.hasMetaDescription) issuesByType.missingMetaDescription++;
      if (!page.hasCanonical) issuesByType.missingCanonical++;
      if (!page.hasJsonLd) issuesByType.missingJsonLd++;
      if (page.imageAltMissing > 0) issuesByType.imageAltIssues += page.imageAltMissing;
      if (page.wordCount < 300) issuesByType.contentIssues++;
    });

    // Estimate hours to fix (average 2 hours per page with issues)
    const estimatedHoursToFix = pagesWithIssues * 2;
    const potentialSavings = estimatedHoursToFix * hourlyRate;

    // Calculate trial savings (first 3 pages)
    const pagesForTrial = Math.min(pagesWithIssues, trialPagesLimit);
    const trialHours = pagesForTrial * 2;
    const trialSavings = trialHours * hourlyRate;

    // Remaining savings after trial
    const remainingSavings = potentialSavings - trialSavings;

    return {
      totalIssues,
      pagesWithIssues,
      estimatedHoursToFix,
      potentialSavings,
      trialSavings,
      remainingSavings,
      issuesByType
    };
  }

  // Generate ROI insights and recommendations
  static generateROIInsights(roi: ROIMetrics): string[] {
    const insights: string[] = [];

    // Savings insights
    if (roi.savings.totalSavings > 1000) {
      insights.push(`Ai economisit peste ${roi.savings.totalSavings}€ comparativ cu munca manuală.`);
    }

    // Time insights
    if (roi.timeMetrics.daysSaved > 5) {
      insights.push(`Ai salvat ${roi.timeMetrics.daysSaved.toFixed(1)} zile lucrătoare.`);
    }

    // Exposure insights
    if (roi.exposureValue.monthlyExposureValue > 5000) {
      insights.push(`Expunerea lunară estimată depășește ${roi.exposureValue.monthlyExposureValue}€.`);
    }

    // AI Search insights
    if (roi.exposureValue.aiSearchExposure > 1000) {
      insights.push(`Expunerea în AI Search valorează ${roi.exposureValue.aiSearchExposure}€ lunar.`);
    }

    // Score insights
    if (roi.optimizationScore.percentageIncrease > 20) {
      insights.push(`Scorul SEO va crește cu peste ${roi.optimizationScore.percentageIncrease.toFixed(1)}%.`);
    }

    return insights;
  }
}
