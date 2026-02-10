export type PlanType = "Free" | "Pro" | "Premium";

export type AgentLock = {
  agent: "ExternalInsightAgent" | "Strategist" | "Surgeon";
  feature: string;
  requiredPlan: PlanType;
};

export type ExternalInsights = {
  trends: {
    source: "simulated";
    topTopics: Array<{ topic: string; momentum: "rising" | "stable" | "declining" }>;
    suggestedAngles: string[];
  };
  aiVisibilityBenchmark: {
    source: "simulated";
    summary: string;
    models: Array<{
      model: string;
      visibilityScore: number; // 0-100
      note: string;
    }>;
    overallScore: number; // 0-100
  };
};

export type StrategistAddons = {
  pro?: {
    metaRewriteSuggestions: Array<{
      titleTemplate: string;
      descriptionTemplate: string;
      rationale: string;
    }>;
    contentAngles: string[];
  };
  premium?: {
    competitorSnapshot: Array<{
      competitor: string;
      perceivedStrength: string;
      exploitableGap: string;
    }>;
    marketPredictions: string[];
    blogPostBlueprints: Array<{
      title: string;
      targetIntent: "informational" | "commercial" | "transactional";
      outline: string[];
    }>;
  };
};

export type StrategistOutput = {
  strategy: import("../../server/strategy-agent").StrategyAnalysis;
  addons?: StrategistAddons;
};

export type SurgeonInjectionArtifact = {
  kind: "cms_api" | "sql" | "gtm" | "jsonld" | "meta_patch" | "content_patch";
  description: string;
  payload: string;
};

export type SurgeonPlan = {
  readyForInjection: boolean;
  target: "WordPress" | "Shopify" | "Custom" | "Unknown";
  artifacts: SurgeonInjectionArtifact[];
};

export type OrchestratorResult = {
  planType: PlanType;
  siteContext: import("../scanner").SiteContext;
  externalInsights?: ExternalInsights;
  strategist: StrategistOutput;
  surgeonPlan?: SurgeonPlan;
  locks: AgentLock[];
};

