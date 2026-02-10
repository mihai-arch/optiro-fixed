import { useState, useEffect, useCallback } from 'react';
import { TrialManager, TrialStatus } from '@/lib/trial-manager';
import { OptimizationEngine, ApprovalQueue, PendingChange } from '@/lib/OptimizationEngine';
import { OptimizationResult } from '@/lib/OptimizationEngine';

export interface UseTrialReturn {
  trialStatus: TrialStatus | null;
  isActive: boolean;
  daysRemaining: number;
  pagesRemaining: number;
  executionMode: 'autopilot' | 'manual_approval';
  approvalQueue: ApprovalQueue;
  canUseFeature: (feature: 'invisible' | 'additive' | 'full_rewrite') => boolean;
  canApplyChanges: () => { canApply: boolean; reason?: string; pagesRemaining?: number };
  startTrial: (planType?: 'normal' | 'ultra') => TrialStatus;
  applyOptimization: (
    engine: OptimizationEngine,
    level: 1 | 2 | 3,
    params: any
  ) => Promise<OptimizationResult>;
  applyChangesToPage: (engine: OptimizationEngine, pageUrl: string) => Promise<{ success: boolean; reason?: string }>;
  approveChange: (engine: OptimizationEngine, changeId: string) => Promise<{ success: boolean; reason?: string }>;
  rejectChange: (engine: OptimizationEngine, changeId: string) => { success: boolean; reason?: string };
  setExecutionMode: (mode: 'autopilot' | 'manual_approval') => void;
  upgrade: (planType: 'normal' | 'ultra') => Promise<{ success: boolean; checkoutUrl?: string; error?: string }>;
  isProcessing: boolean;
  refreshApprovalQueue: (engine: OptimizationEngine) => void;
}

export function useTrial(): UseTrialReturn {
  const [trialStatus, setTrialStatus] = useState<TrialStatus | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [executionMode, setExecutionModeState] = useState<'autopilot' | 'manual_approval'>('manual_approval');
  const [approvalQueue, setApprovalQueue] = useState<ApprovalQueue>({
    changes: [],
    totalChanges: 0,
    pendingChanges: 0,
    appliedChanges: 0
  });
  const trialManager = TrialManager.getInstance();

  // Update trial status every minute
  useEffect(() => {
    const updateStatus = () => {
      const status = trialManager.getTrialStatus();
      setTrialStatus(status);
      if (status) {
        setExecutionModeState(status.executionMode);
      }
    };

    updateStatus();
    const interval = setInterval(updateStatus, 60000);

    return () => clearInterval(interval);
  }, [trialManager]);

  const isActive = trialStatus?.isActive ?? false;
  const daysRemaining = trialStatus?.daysRemaining ?? 0;
  const pagesRemaining = trialManager.getPagesRemaining();

  const canUseFeature = useCallback((feature: 'invisible' | 'additive' | 'full_rewrite') => {
    return trialManager.canModifyFeature(feature);
  }, [trialManager]);

  const canApplyChanges = useCallback(() => {
    const trialStatus = trialManager.getTrialStatus();
    
    if (!trialStatus?.isActive) {
      return {
        canApply: false,
        reason: 'Trial-ul nu este activ. Începe un trial gratuit de 7 zile.'
      };
    }

    const pagesRemaining = trialManager.getPagesRemaining();
    if (pagesRemaining <= 0) {
      return {
        canApply: false,
        reason: `Ai atins limita de ${trialStatus.maxPagesAllowed} pagini în trial. Faceți upgrade pentru a continua.`,
        pagesRemaining: 0
      };
    }

    return {
      canApply: true,
      pagesRemaining
    };
  }, [trialManager]);

  const startTrial = useCallback((planType: 'normal' | 'ultra' = 'normal') => {
    const status = trialManager.startTrial(planType);
    setTrialStatus(status);
    return status;
  }, [trialManager]);

  const applyOptimization = useCallback(async (
    engine: OptimizationEngine,
    level: 1 | 2 | 3,
    params: any
  ): Promise<OptimizationResult> => {
    let result: OptimizationResult;

    switch (level) {
      case 1:
        result = await engine.applyLevel1Optimization(params.keywords, params.targetAudience);
        break;
      case 2:
        result = await engine.applyLevel2Optimization(params.keywords, params.faqData);
        break;
      case 3:
        result = await engine.applyLevel3Optimization(params.primaryKeyword, params.secondaryKeywords, params.targetAudience);
        break;
      default:
        throw new Error(`Invalid optimization level: ${level}`);
    }

    return result;
  }, []);

  const applyChangesToPage = useCallback(async (
    engine: OptimizationEngine,
    pageUrl: string
  ): Promise<{ success: boolean; reason?: string }> => {
    return await engine.applyChangesToPage(pageUrl);
  }, []);

  const upgrade = useCallback(async (planType: 'normal' | 'ultra') => {
    setIsProcessing(true);
    try {
      const result = await trialManager.initiateCheckout(planType, true);
      return result;
    } finally {
      setIsProcessing(false);
    }
  }, [trialManager]);

  const approveChange = useCallback(async (engine: OptimizationEngine, changeId: string) => {
    setIsProcessing(true);
    try {
      const result = await engine.approveChange(changeId);
      refreshApprovalQueue(engine);
      return result;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const rejectChange = useCallback((engine: OptimizationEngine, changeId: string) => {
    const result = engine.rejectChange(changeId);
    refreshApprovalQueue(engine);
    return result;
  }, []);

  const setExecutionMode = useCallback((mode: 'autopilot' | 'manual_approval') => {
    trialManager.setExecutionMode(mode);
    setExecutionModeState(mode);
  }, [trialManager]);

  const refreshApprovalQueue = useCallback((engine: OptimizationEngine) => {
    setApprovalQueue(engine.getApprovalQueue());
  }, []);

  return {
    trialStatus,
    isActive,
    daysRemaining,
    pagesRemaining,
    executionMode,
    approvalQueue,
    canUseFeature,
    canApplyChanges,
    startTrial,
    applyOptimization,
    applyChangesToPage,
    approveChange,
    rejectChange,
    setExecutionMode,
    upgrade,
    isProcessing,
    refreshApprovalQueue
  };
}
