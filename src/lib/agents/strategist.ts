import type { SiteContext } from "@/lib/scanner";
import { analyzeSiteStrategy, type StrategyAnalysis } from "@/server/strategy-agent";
import type { ExternalInsights, PlanType, StrategistAddons, StrategistOutput } from "./types";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function scoreFromContext(siteContext: SiteContext) {
  let score = 0;

  // JSON-LD (entity/trust)
  score += siteContext.technical.jsonLd.present ? 28 : 6;

  // Headings structure
  const h1Count = siteContext.content.headings.flat.h1.length;
  const h2Count = siteContext.content.headings.flat.h2.length;
  score += h1Count >= 1 ? 12 : 0;
  score += h1Count === 1 ? 6 : 0;
  score += h2Count >= 2 ? 10 : h2Count >= 1 ? 6 : 0;

  // Meta
  score += siteContext.meta.title ? 8 : 0;
  score += siteContext.meta.description ? 10 : 0;
  score += siteContext.meta.canonical ? 6 : 0;

  // Robots
  score += siteContext.technical.robotsTxt.exists ? 6 : 0;

  // Content density proxy (excerpt length)
  const len = siteContext.content.bodyExcerpt2000.length;
  score += len >= 1200 ? 10 : len >= 700 ? 7 : len >= 300 ? 4 : 0;

  // Alt text coverage
  const totalImgs = siteContext.accessibility.images.total;
  if (totalImgs > 0) {
    const coverage = siteContext.accessibility.images.withAlt / totalImgs;
    score += coverage >= 0.8 ? 10 : coverage >= 0.5 ? 6 : 2;
  } else {
    score += 4; // no images = no accessibility penalty here
  }

  return clamp(Math.round(score), 1, 100);
}

function authorityFromScore(score: number): string {
  if (score >= 80) return "Niche Leader";
  if (score >= 60) return "Emerging Brand";
  if (score >= 40) return "Under-optimized";
  return "Invisible to AI";
}

function buildFreeStrategy(siteContext: SiteContext): StrategyAnalysis {
  const geo_score = scoreFromContext(siteContext);

  const missingSchema = !siteContext.technical.jsonLd.present;
  const weakH = siteContext.content.headings.flat.h1.length !== 1 || siteContext.content.headings.flat.h2.length < 2;
  const missingMetaDesc = !siteContext.meta.description;

  const action_plan_top_3 = [
    missingSchema
      ? {
          task: "Adaugă Schema JSON-LD pentru Organization/LocalBusiness + WebSite + WebPage",
          impact: "Creează o entitate clară pentru Answer Engines și crește șansele de recomandare/citare.",
        }
      : {
          task: "Îmbunătățește schema existentă: include brand, logo, sameAs, servicii/produse, contact",
          impact: "Crește consistența entității și reduce ambiguitatea pentru AI.",
        },
    weakH
      ? {
          task: "Refă ierarhia H-urilor: 1×H1 (promisiune), 4–8×H2 (subteme), H3 pentru detalii",
          impact: "Ajută Answer Engines să extragă răspunsuri și să înțeleagă structura informației.",
        }
      : {
          task: "Optimizează H2/H3 pentru întrebări și intenții (probleme, beneficii, dovezi, comparații)",
          impact: "Crește relevanța pe interogări naturale și îmbunătățește citabilitatea în AI.",
        },
    missingMetaDesc
      ? {
          task: "Scrie Meta Description orientat pe intenție: cine ești, ce faci, dovada, CTA",
          impact: "Îmbunătățește CTR și contextul semantic folosit de crawlers/LLM retrieval.",
        }
      : {
          task: "Crește densitatea informațională: adaugă dovezi, cifre, garanții, policy-uri, FAQ",
          impact: "AI preferă surse cu informație verificabilă; cresc șansele de recomandare.",
        },
  ];

  return {
    geo_score,
    brand_authority_rank: authorityFromScore(geo_score),
    strategic_analysis: {
      ai_perception:
        "AI-ul vede un brand cu semnale parțiale: câteva indicii de ofertă, dar insuficientă structurare pentru răspunsuri ferme și citări.",
      critical_gap:
        missingSchema
          ? "Lipsa unei entități clare (Schema JSON-LD) – modelul nu are ancore pentru a „ști” cine e brandul și ce oferă."
          : weakH
            ? "Structură slabă a conținutului (H-uri) – informația nu e segmentată pentru Answer Engines."
            : "Densitate informațională insuficientă / lipsă dovezi – AI evită recomandări fără semnale de încredere.",
    },
    action_plan_top_3,
  };
}

export class StrategistAgent {
  async analyze(input: {
    planType: PlanType;
    siteContext: SiteContext;
    externalInsights?: ExternalInsights;
  }): Promise<StrategistOutput> {
    const { planType, siteContext } = input;

    if (planType === "Free") {
      return { strategy: buildFreeStrategy(siteContext) };
    }

    const addons: StrategistAddons = {};

    if (planType === "Pro" && input.externalInsights) {
      addons.pro = {
        metaRewriteSuggestions: [
          {
            titleTemplate: "Brand | Beneficiu principal în 7 cuvinte (2026)",
            descriptionTemplate:
              "Ce faci + pentru cine + dovadă (cifre/garanție) + diferențiator + CTA. (150–160 caractere)",
            rationale:
              "În Answer Engines, meta-ul trebuie să fie citabil și să ofere semnale clare de entitate + rezultat.",
          },
          {
            titleTemplate: "Serviciu/Produs | Alternativă la X | Brand",
            descriptionTemplate:
              "Compară pe scurt: de ce tu vs. alternativa X + avantaj măsurabil + CTA.",
            rationale:
              "Crește relevanța pe interogări de tip ‘alternativă la’ și îmbunătățește intenția comercială.",
          },
        ],
        contentAngles: input.externalInsights.trends.suggestedAngles,
      };
    }

    if (planType === "Premium") {
      // simulări “market/competitors/blog” (până la integrarea reală)
      addons.premium = {
        competitorSnapshot: [
          {
            competitor: "Competitor A",
            perceivedStrength: "Conținut comparativ bine structurat + FAQ",
            exploitableGap: "Lipsă entity/schema completă + dovezi slabe",
          },
          {
            competitor: "Competitor B",
            perceivedStrength: "Autoritate prin citări și parteneriate",
            exploitableGap: "UX slab pe mobile + pagini fără răspunsuri concise",
          },
          {
            competitor: "Competitor C",
            perceivedStrength: "Prezență socială consistentă + recenzii",
            exploitableGap: "Fără ‘why us’ clar, fără structură Answer Engine",
          },
        ],
        marketPredictions: [
          "2026: Answer Engines vor favoriza brandurile cu entity + dovezi verificabile (date, surse, politici).",
          "Paginile de tip ‘compară’ + ‘alternative’ vor crește în trafic, mai ales pe nișe comerciale.",
          "Conținutul ‘tool-like’ (calculatoare, configuratoare) va deveni un diferențiator major pentru citări AI.",
        ],
        blogPostBlueprints: [
          {
            title: "Cum te aleg AI-urile în 2026: checklist GEO pentru branduri",
            targetIntent: "informational",
            outline: ["Ce caută Answer Engines", "Entity + Schema", "Dovezi și citări", "Structură H/FAQ", "Plan 30 zile"],
          },
          {
            title: "Alternative la X: comparație orientată pe rezultate și încredere",
            targetIntent: "commercial",
            outline: ["Criterii de selecție", "Comparație rapidă", "Cazuri de utilizare", "Dovezi", "Recomandare finală"],
          },
          {
            title: "Top 10 greșeli care te fac invizibil pentru ChatGPT/Perplexity",
            targetIntent: "informational",
            outline: ["Schema lipsă", "H-uri haotice", "Fără FAQ", "Fără dovezi", "Cum repari rapid"],
          },
        ],
      };
    }

    // Pro/Premium: LLM (extensibil)
    // Notă: momentan folosim `analyzeSiteStrategy` (LLM). Pentru Pro/Premium vom îmbogăți contextul în userMessage.
    // Ca să nu duplicăm date brute, includem doar insight-urile simulate ca semnale suplimentare.
    if (input.externalInsights || addons.pro || addons.premium) {
      // Injectăm insight-uri ca "context" (LLM le poate folosi pentru trend/meta rewrite etc.)
      // Fără a repeta titluri/H-uri brute – sunt deja în siteContext, dar output-ul e constrâns la JSON procesat.
      const enriched = {
        ...siteContext,
        _externalInsights: input.externalInsights,
        _addons: addons,
        _planType: planType,
      } as unknown as SiteContext;
      const strategy = await analyzeSiteStrategy(enriched);
      return { strategy, addons };
    }

    const strategy = await analyzeSiteStrategy(siteContext);
    return { strategy, addons };
  }
}

