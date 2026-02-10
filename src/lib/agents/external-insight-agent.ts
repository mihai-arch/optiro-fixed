import type { SiteContext } from "@/lib/scanner";
import type { ExternalInsights } from "./types";

function hashStringToInt(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export class ExternalInsightAgent {
  /**
   * Simulare: Google Trends + benchmark 10+ "AI-uri".
   * (Hook-ul e aici ca ulterior să înlocuim simularea cu API real.)
   */
  async getInsights(siteContext: SiteContext): Promise<ExternalInsights> {
    const seed = hashStringToInt(siteContext.url.requestedUrl);
    const nicheHints = [
      "ecommerce", "servicii locale", "SaaS B2B", "educație", "imobiliare",
      "medical", "financiar", "turism", "auto", "beauty",
    ];
    const niche = nicheHints[seed % nicheHints.length];

    const topicsBase = [
      "comparatoare de preț",
      "ghid complet 2026",
      "ce este + cum funcționează",
      "alternativă la",
      "best of / top 10",
      "calculator / estimator",
      "studii de caz",
      "recenzii verificate",
    ];

    const momentumPick = (i: number) => (seed + i) % 3 === 0 ? "rising" : (seed + i) % 3 === 1 ? "stable" : "declining";

    const topTopics = topicsBase.slice(0, 5).map((t, i) => ({
      topic: `${t} (${niche})`,
      momentum: momentumPick(i) as "rising" | "stable" | "declining",
    }));

    const suggestedAngles = [
      `Construiește o pagină „De ce noi” orientată pe entity + trust pentru ${niche}.`,
      "Publică un FAQ care răspunde direct întrebărilor cu intenție comercială.",
      "Adaugă comparații și dovezi (date, certificări, parteneri) pentru a crește citabilitatea AI.",
    ];

    const models = [
      "ChatGPT", "Gemini", "Perplexity", "Claude", "Copilot", "Mistral",
      "DeepSeek", "You.com", "Brave Search AI", "Kagi Assistant", "Phind", "Elicit",
    ];

    const modelScores = models.map((m, i) => {
      const base = 35 + ((seed + i * 17) % 55);
      const visibilityScore = clamp(base, 0, 100);
      return {
        model: m,
        visibilityScore,
        note:
          visibilityScore >= 75
            ? "Semnale bune, dar încă e loc de citări/entitate."
            : visibilityScore >= 55
              ? "Mediu: lipsesc semnale de entitate și răspunsuri concise."
              : "Scăzut: conținut slab structurat sau lipsă schema/trust.",
      };
    });

    const overallScore = Math.round(
      modelScores.reduce((acc, s) => acc + s.visibilityScore, 0) / modelScores.length,
    );

    return {
      trends: {
        source: "simulated",
        topTopics,
        suggestedAngles,
      },
      aiVisibilityBenchmark: {
        source: "simulated",
        summary: `Benchmark simulat pe 10+ Answer Engines pentru nișa: ${niche}.`,
        models: modelScores,
        overallScore,
      },
    };
  }
}

