import { scanWebsite } from "@/lib/scanner";
import type { ExternalInsights, OrchestratorResult, PlanType } from "./types";
import { ExternalInsightAgent } from "./external-insight-agent";
import { StrategistAgent } from "./strategist";
import { SurgeonAgent } from "./surgeon";

function locksForPlan(planType: PlanType) {
  const locks: OrchestratorResult["locks"] = [];

  // External Insights e activ pentru TOATE planurile
  // Nu mai blocăm nimic pentru Free

  if (planType === "Pro") {
    locks.push(
      { agent: "Surgeon", feature: "Competitor + market + auto blog generation + injection", requiredPlan: "Premium" },
    );
  }

  return locks;
}

export class Orchestrator {
  private external = new ExternalInsightAgent();
  private strategist = new StrategistAgent();
  private surgeon = new SurgeonAgent();

  async run(input: { url: string; planType: PlanType }): Promise<OrchestratorResult> {
    const { url, planType } = input;

    // Pas 1: Crawler
    const scan = await scanWebsite(url);
    const siteContext = scan.siteContext;

    // Pas 2: External insight (Pro+)
    let externalInsights: ExternalInsights | undefined;
    // Activăm pentru TOATE planurile pentru a genera email detaliat
    externalInsights = await this.external.getInsights(siteContext);

    // Pas 3: Strategist
    const strategist = await this.strategist.analyze({
      planType,
      siteContext,
      externalInsights,
    });

    // Pas 4: Surgeon (Premium)
    const surgeonPlan = await this.surgeon.prepareInjection({
      planType,
      siteContext,
      strategy: strategist.strategy,
      externalInsights,
    });

    return {
      planType,
      siteContext,
      externalInsights,
      strategist,
      surgeonPlan: surgeonPlan.readyForInjection ? surgeonPlan : undefined,
      locks: locksForPlan(planType),
    };
  }
}

