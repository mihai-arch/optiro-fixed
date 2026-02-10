// Serper.dev API integration for real Google Search results in Romania

export interface SerperSearchResult {
  title: string;
  link: string;
  snippet: string;
  displayedLink: string;
  favicon: string;
  date?: string;
}

export interface SerperSearchResponse {
  searchParameters: {
    q: string;
    gl: string;
    hl: string;
    type: string;
    num: number;
  };
  organic: SerperSearchResult[];
  peopleAlsoAsk?: Array<{
    question: string;
    snippet: string;
    title: string;
    link: string;
  }>;
  relatedSearches?: string[];
  knowledgeGraph?: {
    title: string;
    type: string;
    description: string;
    url: string;
    image?: string;
  };
  topAds?: SerperSearchResult[];
  bottomAds?: SerperSearchResult[];
}

export interface CompetitorAnalysis {
  domain: string;
  title: string;
  snippet: string;
  position: number;
  isDirectCompetitor: boolean;
  similarityScore: number;
  trafficEstimate: number;
  keywordsOverlap: number;
}

export interface KeywordData {
  keyword: string;
  monthlyVolume: number;
  difficulty: number;
  cpc: number;
  source: 'google' | 'ai_search' | 'competitor_analysis';
  searchResults?: SerperSearchResult[];
  competitors?: CompetitorAnalysis[];
}

export class SerperAPI {
  private static readonly BASE_URL = 'https://google.serper.dev/search';
  private static readonly API_KEY = import.meta.env.VITE_SERPER_API_KEY || 'your-serper-api-key';
  private static readonly ROMANIA_GL = 'ro';
  private static readonly ROMANIAN_HL = 'ro';

  static async search(query: string, num: number = 10): Promise<SerperSearchResponse> {
    try {
      const response = await fetch(this.BASE_URL, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: query,
          gl: this.ROMANIA_GL,
          hl: this.ROMANIAN_HL,
          num,
          type: 'search',
        }),
      });

      if (!response.ok) {
        throw new Error(`Serper API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching search results from Serper:', error);
      throw error;
    }
  }

  static async analyzeCompetitors(query: string, targetDomain: string): Promise<CompetitorAnalysis[]> {
    try {
      const searchResults = await this.search(query, 20);
      const competitors: CompetitorAnalysis[] = [];

      searchResults.organic.forEach((result, index) => {
        const domain = this.extractDomain(result.link);
        
        // Skip if it's the target domain itself
        if (domain === targetDomain) {
          return;
        }

        const competitor: CompetitorAnalysis = {
          domain,
          title: result.title,
          snippet: result.snippet,
          position: index + 1,
          isDirectCompetitor: this.isDirectCompetitor(domain, targetDomain),
          similarityScore: this.calculateSimilarityScore(result.snippet, query),
          trafficEstimate: this.estimateTraffic(index + 1),
          keywordsOverlap: this.estimateKeywordsOverlap(result.snippet, query),
        };

        competitors.push(competitor);
      });

      // Sort by relevance and return top competitors
      return competitors
        .sort((a, b) => {
          // Prioritize direct competitors with high similarity
          if (a.isDirectCompetitor && !b.isDirectCompetitor) return -1;
          if (!a.isDirectCompetitor && b.isDirectCompetitor) return 1;
          
          // Then by similarity score
          if (b.similarityScore !== a.similarityScore) {
            return b.similarityScore - a.similarityScore;
          }
          
          // Finally by position
          return a.position - b.position;
        })
        .slice(0, 10);
    } catch (error) {
      console.error('Error analyzing competitors:', error);
      return [];
    }
  }

  static async getKeywordData(keywords: string[]): Promise<KeywordData[]> {
    const keywordData: KeywordData[] = [];

    for (const keyword of keywords) {
      try {
        const searchResults = await this.search(keyword, 10);
        const competitors = await this.analyzeCompetitors(keyword, '');

        const data: KeywordData = {
          keyword,
          monthlyVolume: this.estimateSearchVolume(keyword),
          difficulty: this.estimateDifficulty(keyword, searchResults.organic),
          cpc: this.estimateCPC(keyword),
          source: 'google',
          searchResults: searchResults.organic,
          competitors: competitors.slice(0, 3), // Top 3 competitors
        };

        keywordData.push(data);
      } catch (error) {
        console.error(`Error getting data for keyword "${keyword}":`, error);
        // Add fallback data
        keywordData.push({
          keyword,
          monthlyVolume: this.estimateSearchVolume(keyword),
          difficulty: 50,
          cpc: 2.5,
          source: 'google',
        });
      }
    }

    return keywordData;
  }

  static async getTopCompetitors(keywords: string[], targetDomain: string): Promise<CompetitorAnalysis[]> {
    const allCompetitors = new Map<string, CompetitorAnalysis>();

    // Analyze competitors for each keyword
    for (const keyword of keywords) {
      try {
        const competitors = await this.analyzeCompetitors(keyword, targetDomain);
        
        competitors.forEach(competitor => {
          const existing = allCompetitors.get(competitor.domain);
          
          if (existing) {
            // Update with better position if found
            if (competitor.position < existing.position) {
              existing.position = competitor.position;
            }
            // Average the similarity scores
            existing.similarityScore = (existing.similarityScore + competitor.similarityScore) / 2;
            // Increment keywords overlap
            existing.keywordsOverlap += 1;
          } else {
            allCompetitors.set(competitor.domain, competitor);
          }
        });
      } catch (error) {
        console.error(`Error analyzing competitors for keyword "${keyword}":`, error);
      }
    }

    // Convert to array and sort by overall relevance
    return Array.from(allCompetitors.values())
      .sort((a, b) => {
        // Prioritize direct competitors
        if (a.isDirectCompetitor && !b.isDirectCompetitor) return -1;
        if (!a.isDirectCompetitor && b.isDirectCompetitor) return 1;
        
        // Then by keywords overlap (more keywords = more relevant)
        if (b.keywordsOverlap !== a.keywordsOverlap) {
          return b.keywordsOverlap - a.keywordsOverlap;
        }
        
        // Then by average position
        return a.position - b.position;
      })
      .slice(0, 3); // Return top 3 competitors
  }

  // Helper methods
  private static extractDomain(url: string): string {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return '';
    }
  }

  private static isDirectCompetitor(domain: string, targetDomain: string): boolean {
    // Define industry keywords for SEO/digital marketing in Romania
    const industryKeywords = [
      'seo', 'optimizare', 'marketing', 'digital', 'agentie', 'web', 'site',
      'online', 'promovare', 'reclama', 'publicitate', 'media', 'content'
    ];

    const domainLower = domain.toLowerCase();
    const targetLower = targetDomain.toLowerCase();

    // Check if domain contains industry keywords
    const hasIndustryKeywords = industryKeywords.some(keyword => 
      domainLower.includes(keyword) || targetLower.includes(keyword)
    );

    // Check if both are .ro domains (Romanian market)
    const bothRomanian = domainLower.endsWith('.ro') && targetLower.endsWith('.ro');

    return hasIndustryKeywords || bothRomanian;
  }

  private static calculateSimilarityScore(snippet: string, query: string): number {
    const snippetWords = snippet.toLowerCase().split(/\s+/);
    const queryWords = query.toLowerCase().split(/\s+/);
    
    const commonWords = queryWords.filter(word => 
      snippetWords.some(snippetWord => 
        snippetWord.includes(word) || word.includes(snippetWord)
      )
    );

    return (commonWords.length / queryWords.length) * 100;
  }

  private static estimateTraffic(position: number): number {
    // Rough traffic estimation based on position (CTR percentages)
    const ctrByPosition = {
      1: 0.30, 2: 0.15, 3: 0.10, 4: 0.08, 5: 0.07,
      6: 0.05, 7: 0.04, 8: 0.03, 9: 0.02, 10: 0.02
    };

    const baseMonthlySearches = 1000; // Base estimate
    const ctr = ctrByPosition[position as keyof typeof ctrByPosition] || 0.01;
    
    return Math.round(baseMonthlySearches * ctr);
  }

  private static estimateKeywordsOverlap(snippet: string, query: string): number {
    const snippetWords = snippet.toLowerCase().split(/\s+/);
    const queryWords = query.toLowerCase().split(/\s+/);
    
    return queryWords.filter(word => 
      snippetWords.some(snippetWord => 
        snippetWord.includes(word) || word.includes(snippetWord)
      )
    ).length;
  }

  private static estimateSearchVolume(keyword: string): number {
    // Rough estimation based on keyword characteristics
    const length = keyword.split(/\s+/).length;
    const hasLocation = /romania|bucuresti|cluj|timisoara|iasi/i.test(keyword);
    const hasCommercialIntent = /pret|preturi|cost|cel mai bun|recenzie|pareri/i.test(keyword);
    
    let baseVolume = 1000;
    
    // Adjust based on characteristics
    if (length === 1) baseVolume *= 3; // Short keywords have higher volume
    if (length > 3) baseVolume *= 0.3; // Long-tail keywords have lower volume
    if (hasLocation) baseVolume *= 0.5; // Local keywords have lower volume
    if (hasCommercialIntent) baseVolume *= 1.5; // Commercial keywords have higher volume
    
    return Math.round(baseVolume * (0.5 + Math.random())); // Add some randomness
  }

  private static estimateDifficulty(keyword: string, searchResults: SerperSearchResult[]): number {
    // Estimate difficulty based on search results
    const hasHighAuthoritySites = searchResults.some(result => 
      result.link.includes('gov.ro') || 
      result.link.includes('wikipedia.org') ||
      result.link.includes('facebook.com') ||
      result.link.includes('youtube.com')
    );

    const hasCommercialSites = searchResults.some(result =>
      result.snippet.toLowerCase().includes('pret') ||
      result.snippet.toLowerCase().includes('cumpara') ||
      result.snippet.toLowerCase().includes('oferta')
    );

    let difficulty = 50; // Base difficulty

    if (hasHighAuthoritySites) difficulty += 20;
    if (hasCommercialSites) difficulty += 15;

    return Math.min(difficulty, 100);
  }

  private static estimateCPC(keyword: string): number {
    // Estimate CPC based on keyword characteristics
    const hasCommercialIntent = /pret|preturi|cost|cel mai bun|recenzie|pareri|cumpara/i.test(keyword);
    const hasServiceIntent = /serviciu|agentie|consultanta|optimizare/i.test(keyword);
    const hasLocation = /romania|bucuresti|cluj|timisoara|iasi/i.test(keyword);
    
    let baseCPC = 2.0; // Base CPC in EUR
    
    if (hasCommercialIntent) baseCPC *= 2.5;
    if (hasServiceIntent) baseCPC *= 2.0;
    if (hasLocation) baseCPC *= 1.5;
    
    return Math.round(baseCPC * 10) / 10; // Round to 1 decimal
  }

  // Method to get real-time search insights for strategy
  static async getSearchInsights(keywords: string[]): Promise<{
    topCompetitors: CompetitorAnalysis[];
    keywordData: KeywordData[];
    marketTrends: {
      averageDifficulty: number;
      averageCPC: number;
      totalVolume: number;
      competitorDensity: number;
    };
  }> {
    const keywordData = await this.getKeywordData(keywords);
    const topCompetitors = await this.getTopCompetitors(keywords, '');
    
    const marketTrends = {
      averageDifficulty: keywordData.reduce((sum, k) => sum + k.difficulty, 0) / keywordData.length,
      averageCPC: keywordData.reduce((sum, k) => sum + k.cpc, 0) / keywordData.length,
      totalVolume: keywordData.reduce((sum, k) => sum + k.monthlyVolume, 0),
      competitorDensity: topCompetitors.length,
    };

    return {
      topCompetitors,
      keywordData,
      marketTrends,
    };
  }
}
