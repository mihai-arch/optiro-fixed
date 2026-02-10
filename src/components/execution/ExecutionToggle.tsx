import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { OptimizationEngine } from '@/lib/OptimizationEngine';
import { TrialManager } from '@/lib/trial-manager';
import { ROICalculator } from '@/lib/roi-calculator';
import { Zap, Shield, AlertTriangle, Info, Lock, TrendingUp, Clock } from 'lucide-react';

interface ExecutionToggleProps {
  engine: OptimizationEngine;
  onModeChange?: (mode: 'autopilot' | 'manual_approval') => void;
}

export function ExecutionToggle({ engine, onModeChange }: ExecutionToggleProps) {
  const [currentMode, setCurrentMode] = useState<'autopilot' | 'manual_approval'>(
    engine.getExecutionMode()
  );
  const [isChanging, setIsChanging] = useState(false);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  const [upgradeBenefits, setUpgradeBenefits] = useState<{
    timeSaved: string;
    moneySaved: string;
    efficiency: string;
  } | null>(null);

  const trialManager = TrialManager.getInstance();
  const trialStatus = trialManager.getTrialStatus();
  const isAutopilotAvailable = trialManager.isAutopilotAvailable();

  const handleModeChange = async (newMode: 'autopilot' | 'manual_approval') => {
    if (newMode === currentMode) return;

    // Check if trying to enable autopilot on restricted plan
    if (newMode === 'autopilot' && !isAutopilotAvailable) {
      await handleAutopilotRestricted();
      return;
    }

    setIsChanging(true);
    
    try {
      engine.setExecutionMode(newMode);
      setCurrentMode(newMode);
      onModeChange?.(newMode);
    } catch (error) {
      console.error('Failed to change execution mode:', error);
    } finally {
      setIsChanging(false);
    }
  };

  const handleAutopilotRestricted = async () => {
    // Calculate ROI benefits for upgrade popup
    try {
      const approvalQueue = engine.getApprovalQueue();
      const appliedChanges = approvalQueue.changes.filter(c => c.status === 'applied');
      
      if (appliedChanges.length > 0) {
        // Calculate potential savings with autopilot
        const currentROI = ROICalculator.calculateQuickMetrics(
          appliedChanges,
          [], // No keywords needed for this calculation
          65, // current SEO score
          50  // previous SEO score
        );

        // Estimate autopilot benefits (2x efficiency)
        const autopilotTimeSaved = currentROI.timeSaved * 2;
        const autopilotMoneySaved = currentROI.moneySaved * 1.5; // 50% more savings
        const efficiency = '200%';

        setUpgradeBenefits({
          timeSaved: `${autopilotTimeSaved.toFixed(1)} ore/lună`,
          moneySaved: `${autopilotMoneySaved.toFixed(0)}€ economisiți/lună`,
          efficiency: `${efficiency} eficiență vs manual`
        });
      }
    } catch (error) {
      console.error('Failed to calculate upgrade benefits:', error);
    }

    setShowUpgradePopup(true);
  };

  const handleUpgrade = () => {
    // Navigate to pricing or trigger upgrade flow
    window.location.href = '/pricing?plan=ultra&source=autopilot-upgrade';
  };

  const isAutopilot = currentMode === 'autopilot';
  const isManual = currentMode === 'manual_approval';

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isAutopilot ? (
            <Zap className="w-5 h-5 text-primary" />
          ) : (
            <Shield className="w-5 h-5 text-primary" />
          )}
          Mod Execuție: {isAutopilot ? 'Autopilot' : 'Manual'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Toggle Switch */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant={isAutopilot ? "default" : "secondary"}>
                {isAutopilot ? 'Autopilot' : 'Manual Approval'}
              </Badge>
              {trialStatus?.isActive && (
                <Badge variant="outline" className="text-xs">
                  Trial Activ
                </Badge>
              )}
              {!isAutopilotAvailable && (
                <Badge variant="destructive" className="text-xs">
                  <Lock className="w-3 h-3 mr-1" />
                  Premium
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {isAutopilot 
                ? 'Modificările se aplică automat pe site' 
                : 'Modificările necesită aprobarea ta înainte de aplicare'
              }
            </p>
            {!isAutopilotAvailable && (
              <p className="text-xs text-orange-600 font-medium">
                Funcție Premium: Treci la Ultra pentru automatizare completă
              </p>
            )}
          </div>
          
          <Switch
            checked={isAutopilot}
            onCheckedChange={(checked) => 
              handleModeChange(checked ? 'autopilot' : 'manual_approval')
            }
            disabled={isChanging || !isAutopilotAvailable}
          />
        </div>

        {/* Mode Description */}
        <div className="space-y-3">
          {isAutopilot ? (
            <Alert>
              <Zap className="h-4 w-4" />
              <AlertDescription>
                <strong>Mod Autopilot:</strong> Toate modificările SEO se aplică automat 
                pe site-ul tău. Ideal pentru utilizatori experimentați care doresc 
                implementare rapidă.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                <strong>Mod Manual:</strong> Poți revizui fiecare modificare înainte 
                de aplicare. Vezi "Before vs After" și aprobă doar ce dorești. 
                Recomandat pentru siguranță maximă.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Trial Impact Warning */}
        {trialStatus?.isActive && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Impact Trial:</strong> Indiferent de mod, limita de{' '}
              <span className="font-semibold">{trialStatus.maxPagesAllowed} pagini</span>{' '}
              se consumă doar la aplicarea efectivă a modificărilor.
              {isManual && ' În mod manual, ai control total asupra consumului.'}
            </AlertDescription>
          </Alert>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <div className="text-2xl font-bold text-primary">
              {isAutopilot ? '∞' : engine.getApprovalQueue().pendingChanges}
            </div>
            <div className="text-xs text-muted-foreground">
              {isAutopilot ? 'Aplicare Automată' : 'Modificări în Așteptare'}
            </div>
          </div>
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <div className="text-2xl font-bold text-primary">
              {trialStatus?.pagesModified || 0}/{trialStatus?.maxPagesAllowed || 0}
            </div>
            <div className="text-xs text-muted-foreground">
              Pagini Modificate
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {isManual && (
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => {
                // Navigate to approval list
                window.location.hash = '#approval-queue';
              }}
            >
              Vezi Lista Aprobări
            </Button>
          )}
          
          <Button 
            variant="default" 
            size="sm" 
            className="flex-1"
            onClick={() => {
              // Navigate to settings
              window.location.hash = '#settings';
            }}
          >
            Setări Avansate
          </Button>
        </div>
      </CardContent>

      {/* Upgrade Popup */}
      {showUpgradePopup && upgradeBenefits && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Deblochează Autopilot</h3>
                <p className="text-sm text-muted-foreground">Funcție exclusivă planului Ultra</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-800 mb-2">Economii Estimate cu Autopilot:</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-green-600" />
                    <span className="text-sm"><strong>{upgradeBenefits.timeSaved}</strong> timp salvat</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-sm"><strong>{upgradeBenefits.moneySaved}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-green-600" />
                    <span className="text-sm"><strong>{upgradeBenefits.efficiency}</strong></span>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">
                  <strong>Ce primești cu Ultra:</strong>
                </p>
                <ul className="text-xs text-blue-700 mt-1 space-y-1">
                  <li>• Aplicare automată a tuturor modificărilor</li>
                  <li>• 5 pagini trial în loc de 3</li>
                  <li>• Toate nivelurile de optimizare deblocate</li>
                  <li>• Suport prioritar</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowUpgradePopup(false)}
              >
                Poate Mai Târziu
              </Button>
              <Button 
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                onClick={handleUpgrade}
              >
                Treci la Ultra
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
