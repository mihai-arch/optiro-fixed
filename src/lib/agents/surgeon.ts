import type { SiteContext } from "@/lib/scanner";
import type { StrategyAnalysis } from "@/server/strategy-agent";
import type { ExternalInsights, PlanType, SurgeonPlan } from "./types";

function safeSnippet(s: string, max = 900) {
  const trimmed = s.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

export class SurgeonAgent {
  /**
   * Execution layer: pregătește artefacte pentru “injection” (nu execută nimic).
   * Pentru Premium returnăm un set mai complet de payload-uri.
   */
  async prepareInjection(input: {
    planType: PlanType;
    siteContext: SiteContext;
    strategy: StrategyAnalysis;
    externalInsights?: ExternalInsights;
  }): Promise<SurgeonPlan> {
    const { planType, siteContext, strategy } = input;

    if (planType !== "Premium") {
      return {
        readyForInjection: false,
        target: "Unknown",
        artifacts: [
          {
            kind: "content_patch",
            description: "Locked: execuție automată (Premium) – generare patch-uri și integrare CMS/API.",
            payload: "Upgrade la Premium pentru a genera payload-uri de injection (CMS/API/SQL/JSON-LD).",
          },
        ],
      };
    }

    const orgName = siteContext.meta.title ? siteContext.meta.title.split("|")[0].trim() : "Brand";
    const canonical = siteContext.meta.canonical ?? siteContext.url.requestedUrl;

    const jsonld = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: orgName,
      url: canonical,
    };

    const jsonLdPayload = safeSnippet(JSON.stringify(jsonld, null, 2), 1200);

    const metaPatch = safeSnippet(
      [
        "<!-- OptiRO Surgeon: Meta Patch (example) -->",
        `<title>${orgName} | Recomandat de AI în 2026</title>`,
        `<meta name="description" content="${(strategy.strategic_analysis.ai_perception ?? "Optimizat pentru Answer Engines.").slice(0, 150)}" />`,
        `<link rel="canonical" href="${canonical}" />`,
      ].join("\n"),
      1200,
    );

    const cmsApiExample = safeSnippet(
      JSON.stringify(
        {
          endpoint: "/cms/pages/:id",
          method: "PATCH",
          body: {
            seo: {
              title: `${orgName} | Optimizat pentru AI`,
              description: "Meta rescris pentru Answer Engines (GEO).",
            },
            schema: {
              jsonld,
            },
          },
        },
        null,
        2,
      ),
      1500,
    );

    const sqlExample = safeSnippet(
      [
        "-- OptiRO Surgeon: SQL patch (exemplu generic)",
        "-- ATENȚIE: adaptează la schema DB-ului tău",
        "UPDATE pages",
        "SET meta_title = 'Optimizat pentru AI',",
        "    meta_description = 'Meta rescris pentru Answer Engines (GEO)'",
        "WHERE slug = '/';",
      ].join("\n"),
      1200,
    );

    return {
      readyForInjection: true,
      target: "Unknown",
      artifacts: [
        {
          kind: "jsonld",
          description: "Schema JSON-LD (Organization) – starter payload.",
          payload: jsonLdPayload,
        },
        {
          kind: "meta_patch",
          description: "Patch HTML pentru title/description/canonical (exemplu).",
          payload: metaPatch,
        },
        {
          kind: "cms_api",
          description: "Exemplu de payload pentru integrare CMS API (PATCH).",
          payload: cmsApiExample,
        },
        {
          kind: "sql",
          description: "Exemplu de patch SQL pentru meta (generic).",
          payload: sqlExample,
        },
      ],
    };
  }
}

