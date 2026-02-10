import { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { OptimizationEngine, PendingChange } from '@/lib/OptimizationEngine';
import { TrialManager } from '@/lib/trial-manager';
import { ImpactCalculator, DetailedImpactMetrics } from '@/lib/impact-calculator';
import { useTrial } from '@/hooks/use-trial';
import { 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  Target,
  ArrowRight,
  CreditCard,
  BarChart3,
  CheckCircle,
  Clock,
  Shield,
  Eye
} from 'lucide-react';

interface NudgeAgentProps {
  engine: OptimizationEngine;
  onUpgrade?: () => void;
  currentSEOScore?: number;
  monthlyTraffic?: number;
  conversionRate?: number;
}

interface ImpactScore {
  totalImprovement: number;
  seoScoreIncrease: number;
  trafficEstimate: string;
  rankingImprovement: string;
  changesByLevel: {
    level1: number;
    level2: number;
    level3: number;
  };
}

export function NudgeAgent({ 
  engine, 
  onUpgrade, 
  currentSEOScore = 50,
  monthlyTraffic = 1000,
  conversionRate = 2.0 
}: NudgeAgentProps) {
  const trial = useTrial();
  const [detailedImpact, setDetailedImpact] = useState<DetailedImpactMetrics | null>(null);
  const [showNudge, setShowNudge] = useState(false);

  const trialStatus = trial.trialStatus;
  const pagesUsed = trialStatus?.pagesModified || 0;
  const maxPages = trialStatus?.maxPagesAllowed || 0;
  const pagesRemaining = maxPages - pagesUsed;

  // Check if we should show the nudge (2 out of 3 pages used)
  useEffect(() => {
    if (trialStatus?.isActive && pagesUsed >= 2 && pagesUsed < maxPages) {
      setShowNudge(true);
    } else {
      setShowNudge(false);
    }
  }, [pagesUsed, maxPages, trialStatus?.isActive]);

  // Calculate detailed impact score
  useEffect(() => {
    const calculateDetailedImpact = () => {
      const approvalQueue = engine.getApprovalQueue();
      const pendingChanges = approvalQueue.changes.filter(c => c.status === 'pending');
      
      if (pendingChanges.length === 0) {
        setDetailedImpact(null);
        return;
      }

      // Use ImpactCalculator for detailed metrics
      const impact = ImpactCalculator.calculateDetailedImpact(
        pendingChanges,
        currentSEOScore,
        monthlyTraffic,
        conversionRate
      );

      setDetailedImpact(impact);
    };

    calculateDetailedImpact();
    const interval = setInterval(calculateDetailedImpact, 5000);
    return () => clearInterval(interval);
  }, [engine, currentSEOScore, monthlyTraffic, conversionRate, trial.approvalQueue]);

  const handleUpgrade = async () => {
    try {
      const result = await trial.upgrade('ultra');
      if (result.success && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      } else {
        console.error('Upgrade failed:', result.error);
        alert('Nu am putut iniția procesul de upgrade. Vă rugăm încercați din nou.');
      }
    } catch (error) {
      console.error('Upgrade error:', error);
      alert('A apărut o eroare. Vă rugăm încercați din nou.');
    }
  };

  const getNudgeMessage = () => {
    if (pagesRemaining === 1) {
      return {
        title: "Ultima pagină disponibilă!",
        description: "Ești la un pas de optimizarea totală. Treci la Pro pentru pagini nelimitate.",
        urgency: "high"
      };
    } else {
      return {
        title: "Trial-ul se apropie de final",
        description: "Ești la un pas de optimizarea totală. Treci la Pro pentru pagini nelimitate.",
        urgency: "medium"
      };
    }
  };

  if (!showNudge && !detailedImpact) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Final Trial Alert */}
      {showNudge && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <div className="flex items-center justify-between w-full">
            <div className="flex-1">
              <AlertDescription className="text-orange-800">
                <strong>{getNudgeMessage().title}</strong> {getNudgeMessage().description}
              </AlertDescription>
            </div>
            <Button 
              onClick={handleUpgrade}
              size="sm"
              className="ml-4 bg-orange-600 hover:bg-orange-700"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Upgrade Now
            </Button>
          </div>
        </Alert>
      )}

      {/* Impact Score Report */}
      {detailedImpact && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Scor de Îmbunătățire Proiectat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Main Score */}
            <div className="text-center p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg">
              <div className="text-3xl font-bold text-primary mb-2">
                +{detailedImpact.seoScoreIncrease}%
              </div>
              <div className="text-sm text-muted-foreground">
                Crește scorul SEO dacă aprobi {trial.approvalQueue.pendingChanges} modificări
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Potențial Optimizare</span>
                <span className="font-medium">{detailedImpact.seoScoreIncrease}%</span>
              </div>
              <Progress value={detailedImpact.seoScoreIncrease} className="h-2" />
            </div>

            {/* Detailed Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-muted/20 rounded-lg">
                <TrendingUp className="w-4 h-4 mx-auto mb-1 text-green-600" />
                <div className="text-lg font-semibold">{detailedImpact.trafficEstimate.percentage}%</div>
                <div className="text-xs text-muted-foreground">Creștere Trafic</div>
              </div>
              <div className="text-center p-3 bg-muted/20 rounded-lg">
                <Target className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                <div className="text-lg font-semibold">{detailedImpact.rankingImprovement.averagePositions}</div>
                <div className="text-xs text-muted-foreground">Poziții Mai Bune</div>
              </div>
              <div className="text-center p-3 bg-muted/20 rounded-lg">
                <Eye className="w-4 h-4 mx-auto mb-1 text-purple-600" />
                <div className="text-lg font-semibold">{detailedImpact.rankingImprovement.top10Keywords}</div>
                <div className="text-xs text-muted-foreground">Keywords Top 10</div>
              </div>
              <div className="text-center p-3 bg-muted/20 rounded-lg">
                <CheckCircle className="w-4 h-4 mx-auto mb-1 text-yellow-600" />
                <div className="text-lg font-semibold">{trial.approvalQueue.pendingChanges}</div>
                <div className="text-xs text-muted-foreground">Total Modificări</div>
              </div>
            </div>

            {/* Technical SEO Improvements */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Îmbunătățiri Tehnice SEO
              </h4>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-2 border rounded">
                  <div className="text-sm font-medium">+{detailedImpact.technicalSEO.pageSpeedScore}</div>
                  <div className="text-xs text-muted-foreground">Page Speed</div>
                </div>
                <div className="text-center p-2 border rounded">
                  <div className="text-sm font-medium">+{detailedImpact.technicalSEO.mobileUsability}</div>
                  <div className="text-xs text-muted-foreground">Mobile</div>
                </div>
                <div className="text-center p-2 border rounded">
                  <div className="text-sm font-medium">+{detailedImpact.technicalSEO.coreWebVitals}</div>
                  <div className="text-xs text-muted-foreground">Core Web Vitals</div>
                </div>
              </div>
            </div>

            {/* Revenue Impact */}
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-green-800">Impact Estimat Venituri</div>
                  <div className="text-xs text-green-600">
                    +{detailedImpact.trafficEstimate.monthlyVisitors} vizitatori/lună
                  </div>
                </div>
                <div className="text-lg font-bold text-green-700">
                  +${detailedImpact.trafficEstimate.revenueImpact}
                </div>
              </div>
            </div>

            {/* Call to Action */}
            {pagesRemaining <= 1 && (
              <div className="pt-2">
                <Button 
                  onClick={handleUpgrade}
                  className="w-full"
                  size="lg"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Deblochează Optimizări Nelimitate
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
