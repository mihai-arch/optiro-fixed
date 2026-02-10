import axios from "axios";
import Groq from "groq-sdk";
import type { SiteContext } from "./scanner.js";
import { SerperAPI, CompetitorAnalysis, KeywordData } from "./serper-api.js";

// Funcție de filtrare chirurgicală a datelor
function filterSiteContextRadical(siteContext: SiteContext): any {
  console.log("🔪 [strategy-agent] Începere filtrare chirurgicală...");
  
  const filtered = {
    url: siteContext.url,
    meta: {
      title: siteContext.meta?.title || '',
      description: siteContext.meta?.description || '',
      canonical: siteContext.meta?.canonical || ''
    },
    technical: {
      robotsTxt: {
        exists: siteContext.technical?.robotsTxt?.exists || false
      },
      jsonLd: {
        present: siteContext.technical?.jsonLd?.present || false
      }
    },
    content: {
      headings: {
        flat: {
          h1: siteContext.content?.headings?.flat?.h1?.slice(0, 5) || [],
          h2: siteContext.content?.headings?.flat?.h2?.slice(0, 10) || [],
          h3: siteContext.content?.headings?.flat?.h3?.slice(0, 15) || []
        }
      },
      bodyExcerpt2000: siteContext.content?.bodyExcerpt2000?.substring(0, 1000) || ''
    },
    accessibility: {
      images: {
        total: siteContext.accessibility?.images?.total || 0,
        withAlt: siteContext.accessibility?.images?.withAlt || 0
      }
    }
  };

  // Filtrare text - eliminăm tag-uri și atribute inutile
  if (filtered.content.bodyExcerpt2000) {
    filtered.content.bodyExcerpt2000 = filtered.content.bodyExcerpt2000
      .replace(/<script[^>]*>.*?<\/script>/gis, '')
      .replace(/<style[^>]*>.*?<\/style>/gis, '')
      .replace(/<svg[^>]*>.*?<\/svg>/gis, '')
      .replace(/<canvas[^>]*>.*?<\/canvas>/gis, '')
      .replace(/<video[^>]*>.*?<\/video>/gis, '')
      .replace(/<!--.*?-->/gs, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Filtrare headere - păstrăm doar textul
  const headingTags = ['h1', 'h2', 'h3'] as const;
  headingTags.forEach(tag => {
    if (filtered.content.headings.flat[tag]) {
      filtered.content.headings.flat[tag] = filtered.content.headings.flat[tag]
        .map((heading: string) => heading
          .replace(/<[^>]*>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
        )
        .filter((heading: string) => heading.length > 0);
    }
  });

  const filteredSize = JSON.stringify(filtered).length;
  console.log(`✅ [strategy-agent] Filtrare completă. Dimensiune redusă la: ${filteredSize} caractere`);
  
  return filtered;
}

// Funcție de chunking pentru date mari
function chunkData(data: any, maxChunkSize: number = 15000): any[] {
  const dataStr = JSON.stringify(data);
  
  if (dataStr.length <= maxChunkSize) {
    return [data];
  }

  console.log(`📦 [strategy-agent] Date prea mari (${dataStr.length} chars), începere chunking...`);
  
  const chunks: any[] = [];
  
  // Chunking logic pe secțiuni
  const sections = {
    meta: { url: data.url, meta: data.meta },
    technical: data.technical,
    content_headings: { headings: data.content.headings },
    content_body: { bodyExcerpt2000: data.content.bodyExcerpt2000 },
    accessibility: data.accessibility
  };

  let currentChunk: any = {};
  let currentSize = 0;

  Object.entries(sections).forEach(([key, section]) => {
    const sectionSize = JSON.stringify(section).length;
    
    if (currentSize + sectionSize > maxChunkSize && currentSize > 0) {
      chunks.push(currentChunk);
      currentChunk = {};
      currentSize = 0;
    }
    
    currentChunk[key] = section;
    currentSize += sectionSize;
  });

  if (currentSize > 0) {
    chunks.push(currentChunk);
  }

  console.log(`📦 [strategy-agent] Date împărțite în ${chunks.length} chunk-uri`);
  return chunks;
}

// Funcție pentru procesare chunk cu Groq
async function processChunkWithGroq(groq: Groq, chunk: any, chunkIndex: number, totalChunks: number): Promise<any> {
  const chunkPrompt = `Ești OptiRO.ai Strategy Agent specializat pe piața din România. Analizează acest chunk ${chunkIndex + 1}/${totalChunks} din siteContext și extrage informațiile SEO cheie pentru optimizare AI.

Chunk de analizat:
${JSON.stringify(chunk, null, 2)}

Context: Analizează pentru piața din România, concentrându-te pe relevanța locală și optimizarea pentru motoarele de căutare AI (GEO).

Returnează un JSON cu:
{
  "geo_score_partial": "scor estimat 1-100 pentru acest chunk (bazat pe Schema.org, densitate informațională, relevanță locală)",
  "key_issues": ["problemă SEO tehnică specifică 1", "problemă SEO tehnică specifică 2"],
  "content_summary": "rezumat conținut și structură relevant pentru piața românească",
  "recommendations": ["recomandare tehnică implementabilă 1", "recomandare tehnică implementabilă 2"]
}

IMPORTANT:
- Fii specific și tehnic în recomandări
- Gândește-te la piața din România și căutări locale
- Răspunde DOAR cu JSON valid, fără markdown`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "Ești OptiRO.ai expert SEO specializat pe România, analizând chunk-uri de date website pentru optimizare AI." },
        { role: "user", content: chunkPrompt }
      ],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error(`Chunk ${chunkIndex + 1}: Fără conținut de la Groq`);
    }

    return JSON.parse(content);
  } catch (error) {
    console.error(`❌ [strategy-agent] Eroare procesare chunk ${chunkIndex + 1}:`, error);
    return {
      geo_score_partial: 50,
      key_issues: ["Eroare procesare chunk"],
      content_summary: "Nu s-a putut procesa",
      recommendations: ["Revizuirea necesară"]
    };
  }
}

// Funcție pentru sinteza finală cu AI Consensus Logic
async function synthesizeFinalReport(groq: Groq, siteContext: SiteContext, externalInsights?: any): Promise<StrategyAnalysis> {
  const consensusPrompt = `Ești OptiRO.ai Strategy Agent specializat pe piața din România. Implementezi AI CONSENSUS LOGIC - nu mai oferi scoruri arbitrare!

AI CONSENSUS LOGIC - INSTRUCȚIUNI PRECISE:
1. SIMULEAZĂ 5 modele AI majore: OpenAI GPT-4, Anthropic Claude, Google Gemini, Meta Llama, Perplexity
2. Fiecare model trebuie să dea un scor geo_score bazat pe datele concrete furnizate
3. CALCULEAZĂ MEDIA ARITMETICĂ a celor 5 scoruri
4. Returnează această medie în geo_score (NU scor arbitrar!)

DATE DE ANALIZAT:
${JSON.stringify(siteContext, null, 2)}

${externalInsights ? `
DATE EXTERNAL INSIGHTS (PRESENȚĂ REALĂ AI):
${JSON.stringify(externalInsights, null, 2)}
` : ''}

PROCES DE SIMULARE AI:
Pentru fiecare model AI (OpenAI, Anthropic, Google, Meta, Perplexity):
- Analizează SEO tehnic: JSON-LD, H-uri, meta tags, robots.txt
- Analizează prezența reală în External Insights (ChatGPT, Perplexity, Gemini)
- Analizează Google Trends vs media nișei din România
- Atribuie un scor 1-100 JUSTIFICAT

EXEMPLU DE JUSTIFICARE:
"OpenAI GPT-4: 75/100 - SEO tehnic bun, prezent în ChatGPT ca sursă"
"Anthropic Claude: 70/100 - JSON-LD corect, dar slab citat în Claude"
"Google Gemini: 65/100 - indexat bine, dar absent din Gemini responses"
"Meta Llama: 80/100 - structură bună pentru AI models"
"Perplexity: 60/100 - invizibil în Perplexity search"

MEDIA CALCULATĂ: (75+70+65+80+60)/5 = 70

GENEAZĂ JSON CU CONSENSUS:
{
  "geo_score": "MEDIA ARITMETICĂ CALCULATĂ (ex: 70)",
  "brand_authority_rank": "Lider de Nișă|Brand Emergent|Sub-optimizat|Invizibil pentru AI",
  "strategic_analysis": {
    "ai_perception": "cum 'vede' AI-ul acest brand (bazat pe simularea celor 5 modele)",
    "critical_gap": "PUNCTUL CRITIC specific (ex: 'Ai SEO tehnic bun, dar ești invizibil pentru 4/5 modele AI majore')",
    "market_position": "poziția reală în competiția AI din România"
  },
  "action_plan_top_3": [
    {
      "task": "acțiune tehnică SPECIFICĂ",
      "impact": "impact real asupra vizibilității AI"
    }
  ],
  "ai_verdict": "verdict final bazat pe consens AI (ex: 'Site-ul tău are un scor mediu de 70/100 conform simulării a 5 modele AI - prezente în 2/5 modele, necesită îmbunătățiri')",
  "ai_quote": "citat direct bazat pe consens (ex: 'Potrivit pentru 60% din modelele AI, dar invizibil pentru Perplexity și Gemini - nevoie de optimizare cross-platform')",
  "external_insights": {
    "ai_consensus": {
      "openai_gpt4": {"score": 75, "reasoning": "prezent în ChatGPT ca sursă autoritară"},
      "anthropic_claude": {"score": 70, "reasoning": "JSON-LD corect, dar slab citat în Claude"},
      "google_gemini": {"score": 65, "reasoning": "indexat bine, dar absent din Gemini responses"},
      "meta_llama": {"score": 80, "reasoning": "structură bună pentru AI models"},
      "perplexity": {"score": 60, "reasoning": "invizibil în Perplexity search"},
      "calculated_average": 70,
      "consensus_strength": "mediu (prezent în 60% din modelele AI)"
    }
  }
}

REGULI STRICTE:
- CALCULEAZĂ MEDIA REALĂ, nu inventa scoruri
- Justifică fiecare scor individual
- Salvează detaliile despre fiecare AI în external_insights.ai_consensus
- Fii ONEST și precis în analiză
- Răspunde DOAR cu JSON valid, fără markdown`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "Ești OptiRO.ai expert SEO specializat pe România, implementând AI CONSENSUS LOGIC pentru evaluare obiectivă." },
        { role: "user", content: consensusPrompt }
      ],
      temperature: 0.3, // Mai mică pentru consistență
      response_format: { type: "json_object" }
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Consensus Analysis: Fără conținut de la Groq");
    }

    let jsonStr = content.trim();
    if (jsonStr.startsWith("```")) {
      const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match) jsonStr = match[1];
    }

    const parsed = JSON.parse(jsonStr) as StrategyAnalysis;
    console.log("✅ [strategy-agent] AI CONSENSUS complet");
    console.log("[strategy-agent] GEO Score (consensus):", parsed.geo_score);
    console.log("[strategy-agent] Brand Authority (consensus):", parsed.brand_authority_rank);
    console.log("[strategy-agent] AI Consensus Details:", parsed.external_insights?.ai_consensus);

    return parsed;
  } catch (error) {
    console.error("❌ [strategy-agent] Eroare AI CONSENSUS:", error);
    throw new StrategyAgentError("Eroare la analiza cu AI CONSENSUS", error);
  }
}

export type StrategyAnalysis = {
  geo_score: number; // 1-100 (media aritmetică calculată din 5 modele AI)
  seo_health_score: number; // Scor SEO general 0-100
  brand_authority_rank: string;
  backlinks_site?: number; // Backlinks ale site-ului analizat
  backlinks_competitor_avg?: number; // Media backlinks competitori
  strategic_analysis: {
    ai_perception: string;
    critical_gap: string;
    market_position?: string;
  };
  action_plan_top_3: Array<{
    task: string;
    impact: string;
  }>;
  // New fields with real search data
  search_insights?: {
    top_competitors: CompetitorAnalysis[];
    keyword_data: KeywordData[];
    market_trends: {
      average_difficulty: number;
      average_cpc: number;
      total_volume: number;
      competitor_density: number;
    };
  };
  competitor_analysis?: {
    top_3_competitors: CompetitorAnalysis[];
    competitive_gaps: string[];
    opportunities: string[];
  };
  // New hyper-critical fields
  ai_verdict?: string;
  ai_quote?: string;
  ai_perception_quote?: string; // Redundant cu ai_quote, dar necesar pentru DB
  full_report_content?: string; // Conținut complet raport
  external_insights?: {
    ai_consensus?: {
      openai_gpt4: { score: number; reasoning: string };
      anthropic_claude: { score: number; reasoning: string };
      google_gemini: { score: number; reasoning: string };
      meta_llama: { score: number; reasoning: string };
      perplexity: { score: number; reasoning: string };
      calculated_average: number;
      consensus_strength: string;
    };
  };
};

export class StrategyAgentError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = "StrategyAgentError";
  }
}

const SYSTEM_PROMPT = `Ești OptiRO.ai Strategy Agent, un expert SEO de elită specializat pe piața din România și pe optimizarea pentru motoarele de căutare bazate pe AI (GEO - Generative Engine Optimization) [cite: 2026-01-18, 2026-01-28].

Misiunea ta: Analizează datele brute primite și generează un raport strategic care să identifice punctele slabe și potențialul de creștere [cite: 2026-01-28].

Reguli de Analiză:

GEO Score (0-100): Calculează-l bazat pe densitatea informațională, prezența datelor structurate (Schema.org) și claritatea răspunsurilor la întrebări tipice ale utilizatorilor.

Brand Authority: Clasifică brandul (ex: 'Lider de Nișă', 'Autoritate în devenire', 'Invizibil în AI').

Top 3 Acțiuni Prioritare: Oferă recomandări specifice și tehnice (ex: 'Adaugă JSON-LD pentru FAQ', nu 'Fă conținut mai bun').

Ton: Profesional, autoritar, dar încurajator, în limba română perfectă [cite: 2026-01-28].

Contextul Analizei (Datele primite): Vei primi un obiect JSON numit siteContext care conține: ierarhia H1-H3, metadate, prezența JSON-LD, statusul robots.txt și un extras de conținut din body.

Instrucțiuni Critice pentru Output (Strict JSON): 
- Generează raportul final ÎN LIMBA ROMÂNĂ cu un ton profesional și axat pe creșterea ROI
- Structura trebuie să fie potrivită pentru trimitere directă pe email către utilizatorii de pe waitlist
- Nu include în răspuns datele brute (nu repeta titlurile sau tag-urile extrase)
- Oferă doar analiza procesată sub forma unui obiect JSON cu următoarea structură:

geo_score (Integer 1-100): Calculează un scor bazat pe:
- Prezența datelor structurate (JSON-LD) - esențiale pentru AI
- Claritatea ierarhiei de titluri (H-uri) pentru algoritmii de tip Answer Engine
- Densitatea informațională a conținutului extras
- Relevanța pentru piața din România și căutări locale

brand_authority_rank (String): O evaluare calitativă a autorității (ex: 'Lider de Nișă', 'Brand Emergent', 'Sub-optimizat', 'Invizibil pentru AI')

strategic_analysis (Object):
- ai_perception: Cum "vede" un model de limbaj acest brand în 2026 pe piața din România?
- critical_gap: Care este cel mai mare obstacol care împiedică AI-ul să recomande acest site acum?

action_plan_top_3 (Array of Objects):
- Fiecare obiect trebuie să conțină task (acțiune tehnică specifică) și impact (de ce ajută la vizibilitatea AI și ROI)
- Acțiunile trebuie să fie concrete și implementabile tehnic

Tonul Răspunsului: Profesional, autoritar, orientat spre acțiune și profit, în limba română perfectă pentru piața locală.

IMPORTANT: Răspunde DOAR cu JSON valid, fără markdown, fără explicații suplimentare.`;

export async function analyzeSiteStrategy(siteContext: SiteContext, externalInsights?: any): Promise<StrategyAnalysis> {
  const apiKey = process.env.GROQ_API_KEY;
  const siteUrl = siteContext.url.finalUrl;

  // Logging detaliat pentru debugging
  console.log("🚀 [strategy-agent] Apelăm Groq pentru URL-ul:", siteUrl);
  console.log("[strategy-agent] GROQ_API_KEY detected:", Boolean(apiKey), "len:", apiKey?.length ?? 0);
  console.log("[strategy-agent] Model ID: llama-3.3-70b-versatile");
  console.log("[strategy-agent] SiteContext keys:", Object.keys(siteContext));

  if (!apiKey?.trim()) {
    console.error("❌ [strategy-agent] GROQ_API_KEY lipsește!");
    throw new StrategyAgentError(
      "GROQ_API_KEY nu este detectat în `process.env`. Verifică: (1) variabila există în `.env`, (2) serverul backend este repornit după modificarea `.env`.",
    );
  }

  console.log("✅ [strategy-agent] Inițializare Groq client...");
  // Initialize Groq client pentru backend (nu mai avem nevoie de dangerouslyAllowBrowser)
  const groq = new Groq({ apiKey });
  console.log("[strategy-agent] Groq client inițializat în backend");

  // PASUL 1: Filtrare chirurgicală a datelor
  const filteredData = filterSiteContextRadical(siteContext);
  
  // PASUL 2: Chunking dacă e necesar
  const chunks = chunkData(filteredData, 15000);
  
  // PASUL 3: Procesare chunk-uri
  const partialResults: any[] = [];
  
  if (chunks.length === 1) {
    // Procesare directă pentru un singur chunk
    console.log("📄 [strategy-agent] Procesare directă (fără chunking)...");
    
    const userMessage = `Analizează următorul siteContext filtrat și returnează strategia SEO în format JSON strict:

SiteContext: ${JSON.stringify(chunks[0], null, 2)}

Generează un raport SEO complet în format JSON cu structura exactă:
{
  "geo_score": 75,
  "seo_health_score": 60,
  "brand_authority_rank": "Brand Emergent",
  "backlinks_site": 3,
  "backlinks_competitor_avg": 14,
  "strategic_analysis": {
    "ai_perception": "Cum vede AI-ul acest brand în 2026",
    "critical_gap": "Cel mai mare obstacol pentru recomandarea AI",
    "market_position": "Poziția în piață față de competitori"
  },
  "action_plan_top_3": [
    {
      "task": "Acțiune prioritară 1",
      "impact": "Impactul acestei acțiuni"
    },
    {
      "task": "Acțiune prioritară 2", 
      "impact": "Impactul acestei acțiuni"
    },
    {
      "task": "Acțiune prioritară 3",
      "impact": "Impactul acestei acțiuni"
    }
  ],
  "ai_verdict": "Verdict final concis despre vizibilitatea site-ului (1-2 propoziții)",
  "ai_quote": "Citat direct despre cum este perceput brandul de AI-urile moderne"
}

IMPORTANT:
- geo_score: 1-100, bazat pe JSON-LD, structura titluri, densitate informațională, relevanță locală
- seo_health_score: 1-100, calculat astfel: robots_txt_exists=true (+10), jsonLd present (+20), are canonical (+10), H1 prezent (+15), meta description prezentă (+15), conținut body bogat (+30)
- brand_authority_rank: unul din: "Lider de Nișă", "Brand Emergent", "Sub-optimizat", "Invizibil pentru AI"
- backlinks_site: estimare backlinks relevante ale site-ului (0-50, bazat pe autoritatea percepută a domeniului)
- backlinks_competitor_avg: media backlink-urilor competitorilor din aceeași nișă (5-50)
- action_plan_top_3: exact 3 acțiuni concrete și implementabile, în română
- ai_verdict: verdict scurt bazat pe analiza completă
- ai_quote: citat în stilul unui model AI care evaluează site-ul
- Totul în limba română
- Răspunde DOAR cu JSON valid, fără markdown`;

    console.log("📏 [strategy-agent] Lungime mesaj filtrat:", userMessage.length, "caractere");
    console.log("🤖 [strategy-agent] Pregătire apel Groq API...");
    console.log("[strategy-agent] Model: llama-3.3-70b-versatile ✅");
    console.log("[strategy-agent] Temperature: 0.7");
    console.log("[strategy-agent] Response format: json_object");
    console.log("[strategy-agent] dangerouslyAllowBrowser: true ✅");

    try {
      console.log("📡 [strategy-agent] Trimitere cerere către Groq...");
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile", // ✅ Model confirmat
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage },
        ],
        temperature: 0.7,
        response_format: { type: "json_object" }, // forțează JSON
      });

      console.log("✅ [strategy-agent] Răspuns primit de la Groq!");
      console.log("[strategy-agent] Response choices:", response.choices?.length || 0);

      const content = response.choices?.[0]?.message?.content;
      if (!content) {
        console.error("❌ [strategy-agent] Groq nu a returnat conținut valid.");
        throw new StrategyAgentError("Groq nu a returnat conținut valid.");
      }

      console.log("📄 [strategy-agent] Content primit, lungime:", content.length);
      console.log("[strategy-agent] Content preview:", content.substring(0, 200) + "...");

      // Parse JSON (poate fi în markdown code blocks sau direct JSON)
      let jsonStr = content.trim();
      if (jsonStr.startsWith("```")) {
        const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (match) jsonStr = match[1];
      }

      console.log("🔍 [strategy-agent] Parsare JSON...");
      const parsed = JSON.parse(jsonStr) as StrategyAnalysis;
      console.log("✅ [strategy-agent] JSON parsat cu succes!");
      console.log("[strategy-agent] GEO Score:", parsed.geo_score);
      console.log("[strategy-agent] Brand Authority:", parsed.brand_authority_rank);
      console.log("[strategy-agent] Actions count:", parsed.action_plan_top_3?.length || 0);

      // Validare de bază
      if (typeof parsed.geo_score !== "number" || parsed.geo_score < 1 || parsed.geo_score > 100) {
        throw new StrategyAgentError("geo_score invalid (trebuie să fie între 1 și 100).");
      }

      if (!parsed.brand_authority_rank || typeof parsed.brand_authority_rank !== "string") {
        throw new StrategyAgentError("brand_authority_rank lipsește sau este invalid.");
      }

      if (!parsed.strategic_analysis?.ai_perception || !parsed.strategic_analysis?.critical_gap) {
        throw new StrategyAgentError("strategic_analysis incomplet.");
      }

      if (!Array.isArray(parsed.action_plan_top_3) || parsed.action_plan_top_3.length !== 3) {
        throw new StrategyAgentError("action_plan_top_3 trebuie să conțină exact 3 acțiuni.");
      }

      return parsed;
    } catch (err) {
      if (err instanceof Error && err.message.includes('Groq')) {
        console.error("[strategy-agent] Groq API error", err.message);
        throw new StrategyAgentError(
          `Groq API error: ${err.message}`,
          err,
        );
      }

      if (err instanceof StrategyAgentError) {
        throw err;
      }

      if (err instanceof SyntaxError) {
        throw new StrategyAgentError("Răspunsul de la Groq nu este JSON valid.", err);
      }

      throw new StrategyAgentError("Eroare neașteptată la analiza strategiei.", err);
    }
  } else {
    // Procesare cu chunking
    console.log(`🔄 [strategy-agent] Procesare cu ${chunks.length} chunk-uri...`);
    
    for (let i = 0; i < chunks.length; i++) {
      console.log(`📦 [strategy-agent] Procesare chunk ${i + 1}/${chunks.length}...`);
      const chunkResult = await processChunkWithGroq(groq, chunks[i], i, chunks.length);
      partialResults.push(chunkResult);
      console.log(`✅ [strategy-agent] Chunk ${i + 1} procesat`);
    }

    // Sinteză finală
    console.log("🔄 [strategy-agent] Sinteză finală din rezultate parțiale...");
    return await synthesizeFinalReport(groq, filteredData, externalInsights);
  }
}
