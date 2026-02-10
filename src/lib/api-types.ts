// API types for backend endpoints
export interface ScanRequest {
  url: string;
}

export interface ScanResponse {
  success: boolean;
  data: {
    siteContext: any;
    strategy: {
      geo_score: number;
      brand_authority_rank: string;
      strategic_analysis: {
        ai_perception: string;
        critical_gap: string;
      };
      action_plan_top_3: Array<{
        task: string;
        impact: string;
      }>;
    };
  };
  message: string;
}

export interface LeadRequest {
  email: string;
  site_url: string;
}

export interface LeadResponse {
  success: boolean;
  lead?: any;
  message: string;
}

export interface SendReportRequest {
  email: string;
  site_url: string;
}

export interface SendReportResponse {
  success: boolean;
  message: string;
  data?: {
    email: string;
    site_url: string;
    geo_score: number;
    brand_authority_rank: string;
  };
}
