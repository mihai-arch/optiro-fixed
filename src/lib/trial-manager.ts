export interface TrialStatus {
  isActive: boolean;
  startDate: string | Date;
  endDate: string | Date;
  daysRemaining: number;
  pagesModified: number;
  maxPagesAllowed: number;
  planType: 'normal' | 'ultra';
  featuresUnlocked: ('invisible' | 'additive' | 'full_rewrite')[];
  executionMode: 'autopilot' | 'manual_approval';
  isAutopilotAvailable?: boolean; // Added for convenience
}

export interface TrialConfig {
  durationDays: number;
  maxPages: number;
  unlockedFeatures: ('invisible' | 'additive' | 'full_rewrite')[];
}

export class TrialManager {
  private static instance: TrialManager;
  private trialStatus: TrialStatus | null = null;

  private constructor() {
    this.loadTrialStatus();
  }

  static getInstance(): TrialManager {
    if (!TrialManager.instance) {
      TrialManager.instance = new TrialManager();
    }
    return TrialManager.instance;
  }

  private loadTrialStatus(): void {
    const stored = localStorage.getItem('optiro_trial_status');
    if (stored) {
      const data = JSON.parse(stored);
      this.trialStatus = {
        ...data,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate)
      };
      this.updateTrialStatus();
    }
  }

  private saveTrialStatus(): void {
    if (this.trialStatus) {
      localStorage.setItem('optiro_trial_status', JSON.stringify(this.trialStatus));
    }
  }

  private updateTrialStatus(): void {
    if (!this.trialStatus) return;

    const now = new Date();
    const endDate = new Date(this.trialStatus.endDate);
    const timeDiff = endDate.getTime() - now.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    this.trialStatus.daysRemaining = Math.max(0, daysDiff);
    this.trialStatus.isActive = daysDiff > 0;
    
    // Update autopilot availability based on plan
    this.trialStatus.isAutopilotAvailable = this.trialStatus.planType === 'ultra';

    this.saveTrialStatus();
  }

  startTrial(planType: 'normal' | 'ultra' = 'normal'): TrialStatus {
    const config = this.getTrialConfig(planType);
    const now = new Date();
    const endDate = new Date(now.getTime() + config.durationDays * 24 * 60 * 60 * 1000);

    this.trialStatus = {
      isActive: true,
      daysRemaining: config.durationDays,
      startDate: now,
      endDate,
      planType,
      pagesModified: 0,
      maxPagesAllowed: config.maxPages,
      featuresUnlocked: config.unlockedFeatures,
      executionMode: 'manual_approval' // Default pentru siguranță
    };

    this.saveTrialStatus();
    return this.trialStatus;
  }

  getTrialStatus(): TrialStatus | null {
    this.updateTrialStatus();
    return this.trialStatus;
  }

  getExecutionMode(): 'autopilot' | 'manual_approval' {
    return this.trialStatus?.executionMode ?? 'manual_approval';
  }

  setExecutionMode(mode: 'autopilot' | 'manual_approval'): boolean {
    const status = this.getTrialStatus();
    
    // Restriction: Autopilot mode is only available for Ultra plan
    if (mode === 'autopilot' && status.planType !== 'ultra') {
      console.warn('[TrialManager] Autopilot mode is only available for Ultra plan');
      return false;
    }
    
    status.executionMode = mode;
    this.saveTrialStatus();
    return true;
  }

  // Check if autopilot mode is available for current plan
  isAutopilotAvailable(): boolean {
    const status = this.getTrialStatus();
    return status.planType === 'ultra';
  }

  isManualApprovalMode(): boolean {
    return this.getExecutionMode() === 'manual_approval';
  }

  isTrialActive(): boolean {
    const status = this.getTrialStatus();
    return status?.isActive ?? false;
  }

  canModifyFeature(feature: 'invisible' | 'additive' | 'full_rewrite'): boolean {
    const status = this.getTrialStatus();
    if (!status?.isActive) return false;
    return status.featuresUnlocked.includes(feature);
  }

  canModifyPage(): boolean {
    const status = this.getTrialStatus();
    if (!status?.isActive) return false;
    return status.pagesModified < status.maxPagesAllowed;
  }

  incrementPageModification(): boolean {
    const status = this.getTrialStatus();
    if (!status?.isActive) return false;
    
    if (status.pagesModified >= status.maxPagesAllowed) {
      return false;
    }

    status.pagesModified++;
    this.saveTrialStatus();
    return true;
  }

  getPagesRemaining(): number {
    const status = this.getTrialStatus();
    if (!status?.isActive) return 0;
    return Math.max(0, status.maxPagesAllowed - status.pagesModified);
  }

  getTrialConfig(planType: 'normal' | 'ultra'): TrialConfig {
    if (planType === 'ultra') {
      return {
        durationDays: 7,
        maxPages: 5,
        unlockedFeatures: ['invisible', 'additive', 'full_rewrite']
      };
    }

    return {
      durationDays: 7,
      maxPages: 3,
      unlockedFeatures: ['invisible', 'additive']
    };
  }

  endTrial(): void {
    if (this.trialStatus) {
      this.trialStatus.isActive = false;
      this.trialStatus.daysRemaining = 0;
      this.saveTrialStatus();
    }
  }

  resetTrial(): void {
    localStorage.removeItem('optiro_trial_status');
    this.trialStatus = null;
  }

  // Stripe integration placeholder
  async initiateCheckout(planType: 'normal' | 'ultra', isTrial: boolean = true): Promise<{ success: boolean; checkoutUrl?: string; error?: string }> {
    try {
      // TODO: Integrate with Stripe Checkout
      // This is a placeholder for Stripe integration
      
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planType,
          trialPeriodDays: isTrial ? 7 : 0,
          currency: 'ron',
          price: planType === 'ultra' ? 249 : 99
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { checkoutUrl } = await response.json();
      
      return {
        success: true,
        checkoutUrl
      };
    } catch (error) {
      console.error('Stripe checkout error:', error);
      return {
        success: false,
        error: 'Nu am putut iniția procesul de plată. Vă rugăm încercați din nou.'
      };
    }
  }
}
