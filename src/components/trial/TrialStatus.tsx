import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrialManager } from '@/lib/trial-manager';
import { ROICalculator, KeywordData } from '@/lib/roi-calculator';
import { OptimizationEngine } from '@/lib/OptimizationEngine';
import { Clock, CheckCircle, AlertCircle, CreditCard, TrendingUp, Eye } from 'lucide-react';

interface TrialStatusProps {
  onUpgrade?: () => void;
  compact?: boolean;
  engine?: OptimizationEngine;
  keywordsIdentified?: KeywordData[];
}

export function TrialStatus({ 
  onUpgrade, 
  compact = false, 
  engine, 
  keywordsIdentified = [] 
}: TrialStatusProps) {
  const [trialStatus, setTrialStatus] = useState(TrialManager.getInstance().getTrialStatus());
  const [isProcessing, setIsProcessing] = useState(false);
  const [roiMessage, setRoiMessage] = useState<string>('');

  useEffect(() => {
    const interval = setInterval(() => {
      setTrialStatus(TrialManager.getInstance().getTrialStatus());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Calculate ROI message for conversion trigger
  useEffect(() => {
    if (trialStatus?.isActive && engine && trialStatus.pagesModified > 0) {
      const approvalQueue = engine.getApprovalQueue();
      const appliedChanges = approvalQueue.changes.filter(c => c.status === 'applied');
      
      if (appliedChanges.length > 0) {
        const quickMetrics = ROICalculator.calculateQuickMetrics(
          appliedChanges,
          keywordsIdentified,
          65, // current SEO score
          50  // previous SEO score
        );

        const formatCurrency = (amount: number) => {
          return new Intl.NumberFormat('ro-RO', {
            style: 'currency',
            currency: 'EUR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          }).format(amount);
        };

        setRoiMessage(
          `Prin aceste ${trialStatus.pagesModified} aprobări, ai economisit deja aproximativ ${formatCurrency(quickMetrics.moneySaved)} și ai generat o expunere de ${formatCurrency(quickMetrics.exposureValue)}. Treci la Pro pentru a debloca întregul potențial al site-ului tău!`
        );
      }
    } else {
      setRoiMessage('');
    }
  }, [trialStatus, engine, keywordsIdentified]);

  const handleUpgrade = async (planType: 'normal' | 'ultra') => {
    setIsProcessing(true);
    const trialManager = TrialManager.getInstance();
    
    try {
      const result = await trialManager.initiateCheckout(planType, true);
      
      if (result.success && result.checkoutUrl) {
        // Redirect to Stripe Checkout
        window.location.href = result.checkoutUrl;
      } else {
        console.error('Checkout error:', result.error);
        // Show error message to user
        alert(result.error || 'A apărut o eroare. Vă rugăm încercați din nou.');
      }
    } catch (error) {
      console.error('Upgrade error:', error);
      alert('A apărut o eroare. Vă rugăm încercați din nou.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!trialStatus?.isActive) {
    if (compact) {
      return (
        <Button 
          onClick={() => handleUpgrade('normal')}
          disabled={isProcessing}
          className="w-full"
        >
          <CreditCard className="w-4 h-4 mr-2" />
          {isProcessing ? 'Se procesează...' : 'Începe 7 zile Gratis'}
        </Button>
      );
    }

    return (
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            Începe Trial Gratuit
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Testează toate funcțiile OptiRO.ai timp de 7 zile, fără obligații.
          </p>
          <div className="grid gap-2">
            <Button 
              onClick={() => handleUpgrade('normal')}
              disabled={isProcessing}
              variant="outline"
              className="w-full"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              {isProcessing ? 'Se procesează...' : 'Plan Normal - 7 zile Gratis'}
            </Button>
            <Button 
              onClick={() => handleUpgrade('ultra')}
              disabled={isProcessing}
              className="w-full"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              {isProcessing ? 'Se procesează...' : 'Plan Ultra - 7 zile Gratis'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const progressPercentage = (trialStatus.daysRemaining / 7) * 100;
  const pagesProgressPercentage = (trialStatus.pagesModified / trialStatus.maxPagesAllowed) * 100;

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="text-xs">
            <Clock className="w-3 h-3 mr-1" />
            {trialStatus.daysRemaining} zile rămase
          </Badge>
          <Badge variant="outline" className="text-xs">
            {trialStatus.pagesModified}/{trialStatus.maxPagesAllowed} pagini
          </Badge>
        </div>
        <Button 
          onClick={() => handleUpgrade(trialStatus.planType)}
          disabled={isProcessing}
          size="sm"
          variant="outline"
          className="w-full"
        >
          <CreditCard className="w-3 h-3 mr-1" />
          {isProcessing ? 'Se procesează...' : 'Upgrade Acum'}
        </Button>
      </div>
    );
  }

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-primary" />
          Trial Activ - {trialStatus.planType.toUpperCase()}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Timp rămas
            </span>
            <span className="font-medium">{trialStatus.daysRemaining} zile</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Pagini modificate</span>
            <span className="font-medium">{trialStatus.pagesModified}/{trialStatus.maxPagesAllowed}</span>
          </div>
          <Progress value={pagesProgressPercentage} className="h-2" />
        </div>

        {/* ROI Conversion Trigger */}
        {roiMessage && (
          <Alert className="border-green-200 bg-green-50">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800 text-sm">
              {roiMessage}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">Funcții deblocate:</p>
          <div className="flex flex-wrap gap-1">
            {trialStatus.featuresUnlocked.map((feature) => (
              <Badge key={feature} variant="secondary" className="text-xs">
                {feature === 'invisible' && 'Invisible'}
                {feature === 'additive' && 'Additive'}
                {feature === 'full_rewrite' && 'Full Rewrite'}
              </Badge>
            ))}
          </div>
        </div>

        <Button 
          onClick={() => handleUpgrade(trialStatus.planType)}
          disabled={isProcessing}
          className="w-full"
        >
          <CreditCard className="w-4 h-4 mr-2" />
          {isProcessing ? 'Se procesează...' : `Upgrade la ${trialStatus.planType === 'normal' ? 'Normal' : 'Ultra'}`}
        </Button>
      </CardContent>
    </Card>
  );
}
