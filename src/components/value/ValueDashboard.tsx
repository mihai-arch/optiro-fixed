import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { OptimizationEngine, PendingChange } from '@/lib/OptimizationEngine';
import { ROICalculator, ROIMetrics, KeywordData } from '@/lib/roi-calculator';
import { ExecutiveReportGenerator } from '@/lib/report-generator';
import { useTrial } from '@/hooks/use-trial';
import { 
  TrendingUp, 
  DollarSign, 
  Clock, 
  Eye,
  Target,
  Zap,
  BarChart3,
  PiggyBank,
  Search,
  Brain,
  Download,
  FileText
} from 'lucide-react';

interface ValueDashboardProps {
  engine: OptimizationEngine;
  keywordsIdentified?: KeywordData[];
  previousSEOScore?: number;
  currentSEOScore?: number;
}

export function ValueDashboard({ 
  engine, 
  keywordsIdentified = [],
  previousSEOScore = 50,
  currentSEOScore = 65
}: ValueDashboardProps) {
  const trial = useTrial();
  const [roiMetrics, setRoiMetrics] = useState<ROIMetrics | null>(null);
  const [quickMetrics, setQuickMetrics] = useState({
    moneySaved: 0,
    exposureValue: 0,
    timeSaved: 0,
    scoreIncrease: 0
  });
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const reportData = ExecutiveReportGenerator.generateReportData(
        engine,
        keywordsIdentified,
        previousSEOScore,
        currentSEOScore
      );
      
      await ExecutiveReportGenerator.exportToPDF(reportData);
    } catch (error) {
      console.error('Error exporting PDF:', error);
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    const calculateROI = () => {
      const approvalQueue = engine.getApprovalQueue();
      const appliedChanges = approvalQueue.changes.filter(c => c.status === 'applied');
      
      if (appliedChanges.length === 0) {
        setQuickMetrics({
          moneySaved: 0,
          exposureValue: 0,
          timeSaved: 0,
          scoreIncrease: 0
        });
        setRoiMetrics(null);
        return;
      }

      // Calculate quick metrics for dashboard
      const quick = ROICalculator.calculateQuickMetrics(
        appliedChanges,
        keywordsIdentified,
        currentSEOScore,
        previousSEOScore
      );
      setQuickMetrics(quick);

      // Calculate full ROI metrics
      const fullROI = ROICalculator.calculateROI({
        appliedChanges,
        pendingChanges: approvalQueue.changes.filter(c => c.status === 'pending'),
        rejectedChanges: approvalQueue.changes.filter(c => c.status === 'rejected'),
        previousSEOScore,
        currentSEOScore,
        keywordsIdentified,
      });
      setRoiMetrics(fullROI);
    };

    calculateROI();
    const interval = setInterval(calculateROI, 5000);
    return () => clearInterval(interval);
  }, [engine, keywordsIdentified, previousSEOScore, currentSEOScore]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatTime = (hours: number) => {
    if (hours < 1) {
      return `${Math.round(hours * 60)} minute`;
    } else if (hours < 8) {
      return `${hours.toFixed(1)} ore`;
    } else {
      return `${(hours / 8).toFixed(1)} zile`;
    }
  };

  return (
    <div className="space-y-4">
      {/* Export PDF Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleExportPDF}
          disabled={isExporting || quickMetrics.moneySaved === 0}
          className="bg-primary hover:bg-primary/90"
        >
          <FileText className="w-4 h-4 mr-2" />
          {isExporting ? 'Se generează...' : 'Descarcă Raportul de Performanță Trial'}
        </Button>
      </div>

      {/* Main Value Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Money Saved */}
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-green-800">
              <PiggyBank className="w-5 h-5" />
              Bani Economisiți Azi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700 mb-2">
              {formatCurrency(quickMetrics.moneySaved)}
            </div>
            <div className="text-sm text-green-600 mb-2">
              Comparativ cu munca manuală (50€/oră)
            </div>
            {roiMetrics && (
              <div className="space-y-1 text-xs text-green-600">
                <div>• Cercetare: {formatTime(roiMetrics.savings.breakdown.research)}</div>
                <div>• Implementare: {formatTime(roiMetrics.savings.breakdown.implementation)}</div>
                <div>• Testare: {formatTime(roiMetrics.savings.breakdown.testing)}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Exposure Value */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Eye className="w-5 h-5" />
              Expunere Potențială
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700 mb-2">
              {formatCurrency(quickMetrics.exposureValue)}/lună
            </div>
            <div className="text-sm text-blue-600 mb-2">
              Vizibilitate în AI Search & Google
            </div>
            {roiMetrics && (
              <div className="space-y-1 text-xs text-blue-600">
                <div>• {roiMetrics.exposureValue.keywordVolume} cuvinte cheie</div>
                <div>• {roiMetrics.exposureValue.estimatedMonthlySearches.toLocaleString()} căutări/lună</div>
                <div>• AI Search: {formatCurrency(roiMetrics.exposureValue.aiSearchExposure)}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Time Saved */}
        <Card className="border-purple-200 bg-purple-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-purple-800">
              <Clock className="w-5 h-5" />
              Timp Salvat
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700 mb-2">
              {formatTime(quickMetrics.timeSaved)}
            </div>
            <div className="text-sm text-purple-600 mb-2">
              Față de munca manuală
            </div>
            {roiMetrics && (
              <div className="space-y-1 text-xs text-purple-600">
                <div>• Timp manual: {formatTime(roiMetrics.timeMetrics.manualTimeHours)}</div>
                <div>• Timp AI: {roiMetrics.timeMetrics.aiTimeMinutes} minute</div>
                <div>• Eficiență: +{roiMetrics.timeMetrics.timeSavedPercentage.toFixed(1)}%</div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed ROI Breakdown */}
      {roiMetrics && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Analiză ROI Detaliată
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Optimization Score Progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Scor Optimizare SEO</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {roiMetrics.optimizationScore.currentScore} → {roiMetrics.optimizationScore.projectedScore}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    +{roiMetrics.optimizationScore.percentageIncrease.toFixed(1)}%
                  </Badge>
                </div>
              </div>
              <Progress 
                value={roiMetrics.optimizationScore.projectedScore} 
                className="h-3"
              />
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-secondary" />
                  <span>Invisible: +{roiMetrics.optimizationScore.scoreByLevel.level1}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span>Additive: +{roiMetrics.optimizationScore.scoreByLevel.level2}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-destructive" />
                  <span>Full Rewrite: +{roiMetrics.optimizationScore.scoreByLevel.level3}</span>
                </div>
              </div>
            </div>

            {/* Value Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Valoare Economică
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Economii Directe</span>
                    <span className="font-medium">{formatCurrency(roiMetrics.savings.totalSavings)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Expunere Lunară</span>
                    <span className="font-medium">{formatCurrency(roiMetrics.exposureValue.monthlyExposureValue)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Expunere Anuală</span>
                    <span className="font-medium">{formatCurrency(roiMetrics.exposureValue.yearlyExposureValue)}</span>
                  </div>
                  <div className="pt-2 border-t">
                    <div className="flex justify-between text-sm font-medium">
                      <span>Valoare Totală Anuală</span>
                      <span className="text-primary">
                        {formatCurrency(
                          roiMetrics.savings.totalSavings * 12 + roiMetrics.exposureValue.yearlyExposureValue
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  Performanță AI
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Modificări Aplicate</span>
                    <span className="font-medium">{trial.approvalQueue.appliedChanges}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Timp Mediu/Modificare</span>
                    <span className="font-medium">
                      {roiMetrics.timeMetrics.aiTimeMinutes / Math.max(trial.approvalQueue.appliedChanges, 1)} min
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Raport Eficiență</span>
                    <span className="font-medium">{roiMetrics.timeMetrics.timeSavedPercentage.toFixed(1)}x</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>ROI Estimat</span>
                    <span className="font-medium text-green-600">
                      {((roiMetrics.savings.totalSavings + roiMetrics.exposureValue.monthlyExposureValue) / 
                        Math.max(roiMetrics.savings.totalSavings * 0.1, 1)).toFixed(1)}x
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Keywords Performance */}
            {roiMetrics.exposureValue.keywordVolume > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Performanță Cuvinte Cheie
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold">{roiMetrics.exposureValue.keywordVolume}</div>
                    <div className="text-xs text-muted-foreground">Cuvinte Cheie</div>
                  </div>
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold">
                      {roiMetrics.exposureValue.estimatedMonthlySearches.toLocaleString()}
                    </div>
                    <div className="text-xs text-muted-foreground">Căutări Lunare</div>
                  </div>
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold">{roiMetrics.exposureValue.costPerClick.toFixed(2)}€</div>
                    <div className="text-xs text-muted-foreground">CPC Mediu</div>
                  </div>
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold text-blue-600">
                      {roiMetrics.exposureValue.aiSearchExposure > 0 ? '+' : ''}
                      {formatCurrency(roiMetrics.exposureValue.aiSearchExposure)}
                    </div>
                    <div className="text-xs text-muted-foreground">AI Search Value</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
