import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExecutionToggle } from '@/components/execution/ExecutionToggle';
import { ApprovalList } from '@/components/approval/ApprovalList';
import { TrialStatus } from '@/components/trial/TrialStatus';
import { NudgeAgent } from '@/components/nudge/NudgeAgent';
import { ValueDashboard } from '@/components/value/ValueDashboard';
import { OptimizationEngine } from '@/lib/OptimizationEngine';
import { SerperAPI, KeywordData } from '@/lib/serper-api';
import { ROICalculator } from '@/lib/roi-calculator';
import { scanSiteStrategic, SiteScanResult } from '@/lib/scanner';
import { useTrial } from '@/hooks/use-trial';
import { Settings, Play, List, Zap, Shield, TrendingUp, Search } from 'lucide-react';

interface DashboardWithApprovalProps {
  siteUrl: string;
}

export function DashboardWithApproval({ siteUrl }: DashboardWithApprovalProps) {
  const [engine] = useState(() => new OptimizationEngine({ url: siteUrl }));
  const [activeTab, setActiveTab] = useState('overview');
  const [isGenerating, setIsGenerating] = useState(false);
  const [realKeywords, setRealKeywords] = useState<KeywordData[]>([]);
  const [isLoadingKeywords, setIsLoadingKeywords] = useState(false);
  const [scanResult, setScanResult] = useState<SiteScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [potentialSavings, setPotentialSavings] = useState<any>(null);
  
  const trial = useTrial();

  // Fetch real keyword data from Serper API
  useEffect(() => {
    const fetchRealKeywords = async () => {
      setIsLoadingKeywords(true);
      try {
        // Extract keywords from site URL for search
        const baseKeywords = [
          'optimizare seo romania',
          'marketing digital bucuresti', 
          'agentie seo cluj',
          'consultanta seo ai',
          'optimizare site local seo'
        ];
        
        const keywordData = await SerperAPI.getKeywordData(baseKeywords);
        setRealKeywords(keywordData);
        console.log('[Dashboard] Real keywords fetched:', keywordData);
      } catch (error) {
        console.warn('[Dashboard] Failed to fetch real keywords, using fallback:', error);
        // Fallback to mock data if API fails
        setRealKeywords([
          { keyword: 'optimizare seo romania', monthlyVolume: 2400, difficulty: 45, cpc: 3.2, source: 'google' as const },
          { keyword: 'marketing digital bucuresti', monthlyVolume: 1800, difficulty: 52, cpc: 2.8, source: 'google' as const },
          { keyword: 'agentie seo cluj', monthlyVolume: 1200, difficulty: 38, cpc: 2.5, source: 'google' as const },
          { keyword: 'consultanta seo ai', monthlyVolume: 800, difficulty: 42, cpc: 4.1, source: 'ai_search' as const },
          { keyword: 'optimizare site local seo', monthlyVolume: 600, difficulty: 35, cpc: 2.2, source: 'ai_search' as const },
        ]);
      } finally {
        setIsLoadingKeywords(false);
      }
    };

    fetchRealKeywords();
  }, []);

  // Perform strategic site scan for potential savings
  useEffect(() => {
    const performStrategicScan = async () => {
      setIsScanning(true);
      try {
        const result = await scanSiteStrategic(siteUrl, {
          maxPages: 20,
          scanSitemap: true,
          timeoutMs: 15000,
          proxyBase: import.meta.env.VITE_CORS_PROXY
        });
        
        setScanResult(result);
        console.log('[Dashboard] Strategic scan completed:', result);
        
        // Calculate potential savings
        const savings = ROICalculator.calculatePotentialSavings({
          scannedPages: result.pages,
          hourlyRate: 50,
          trialPagesLimit: 3
        });
        
        setPotentialSavings(savings);
        console.log('[Dashboard] Potential savings calculated:', savings);
        
      } catch (error) {
        console.warn('[Dashboard] Strategic scan failed:', error);
      } finally {
        setIsScanning(false);
      }
    };

    performStrategicScan();
  }, [siteUrl]);

  useEffect(() => {
    trial.refreshApprovalQueue(engine);
  }, [engine, trial]);

  const handleGenerateOptimizations = async () => {
    setIsGenerating(true);
    
    try {
      // Exemplu: Generează optimizări de nivel 1
      const result = await engine.applyLevel1Optimization(
        ['seo optimizare', 'marketing digital'],
        'companii mici si mijlocii'
      );
      
      console.log('Optimization result:', result);
      trial.refreshApprovalQueue(engine);
      
      // Dacă sunt în modul autopilot, aplică automat
      if (trial.executionMode === 'autopilot' && result.changes.length > 0) {
        // Aici s-ar aplica automat modificările
        console.log('Auto-applying changes in autopilot mode');
      }
    } catch (error) {
      console.error('Failed to generate optimizations:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModeChange = (mode: 'autopilot' | 'manual_approval') => {
    trial.setExecutionMode(mode);
    console.log('Execution mode changed to:', mode);
  };

  const handleApprovalComplete = (changeId: string) => {
    console.log('Change approved:', changeId);
    trial.refreshApprovalQueue(engine);
  };

  const handleRejectionComplete = (changeId: string) => {
    console.log('Change rejected:', changeId);
    trial.refreshApprovalQueue(engine);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard Optimizare SEO</h1>
          <p className="text-muted-foreground">
            {siteUrl} • Mod: {trial.executionMode === 'autopilot' ? 'Autopilot' : 'Manual Approval'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleGenerateOptimizations}
            disabled={isGenerating || !trial.isActive}
            className="flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            {isGenerating ? 'Se generează...' : 'Generează Optimizări'}
          </Button>
        </div>
      </div>

      {/* Trial Status */}
      <TrialStatus onUpgrade={() => trial.upgrade('normal')} />

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="execution" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Execuție
          </TabsTrigger>
          <TabsTrigger value="approval" className="flex items-center gap-2">
            <List className="w-4 h-4" />
            Aprobări
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Setări
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          {/* Strategic Scan Results - Top Priority */}
          {potentialSavings && (
            <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <Search className="w-5 h-5" />
                  Analiză Strategică Completă
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-white rounded-lg border border-green-200">
                    <div className="text-2xl font-bold text-green-600">
                      {scanResult?.scannedPages || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Pagini Scanate</div>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg border border-green-200">
                    <div className="text-2xl font-bold text-green-600">
                      {potentialSavings.totalIssues}
                    </div>
                    <div className="text-sm text-muted-foreground">Probleme SEO Găsite</div>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg border border-green-200">
                    <div className="text-2xl font-bold text-green-600">
                      {potentialSavings.potentialSavings}€
                    </div>
                    <div className="text-sm text-muted-foreground">Economii Potentiale</div>
                  </div>
                </div>
                
                <div className="bg-green-100 border border-green-300 rounded-lg p-4">
                  <p className="text-green-800 font-medium text-center">
                    🎯 Am analizat {scanResult?.scannedPages || 0} pagini și am găsit oportunități de {potentialSavings.potentialSavings}€. 
                    Poți începe să aplici optimizările gratuit pe primele 3 pagini acum!
                  </p>
                </div>
                
                <div className="flex gap-3">
                  <Button 
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => setActiveTab('execution')}
                  >
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Aplică Optimizări (3 Pagini Gratis)
                  </Button>
                  <Button 
                    variant="outline"
                    className="flex-1"
                    onClick={() => window.location.href = '/pricing?plan=ultra&source=strategic-scan'}
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Deblochează Toate Paginile ({potentialSavings.remainingSavings}€)
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Value Dashboard - Top Widget */}
          <ValueDashboard 
            engine={engine}
            keywordsIdentified={realKeywords}
            previousSEOScore={50}
            currentSEOScore={65}
          />

          {/* Nudge Agent - Alertă și Impact */}
          <NudgeAgent 
            engine={engine}
            currentSEOScore={65}
            monthlyTraffic={1200}
            conversionRate={2.5}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ExecutionToggle 
              engine={engine} 
              onModeChange={handleModeChange}
            />
            
            <Card>
              <CardHeader>
                <CardTitle>Statistici Trial</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {trial.daysRemaining}
                    </div>
                    <div className="text-sm text-muted-foreground">Zile Rămase</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {trial.pagesRemaining}
                    </div>
                    <div className="text-sm text-muted-foreground">Pagini Rămase</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Modificări în Așteptare</span>
                    <span className="font-semibold">{trial.approvalQueue.pendingChanges}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Modificări Aplicate</span>
                    <span className="font-semibold">{trial.approvalQueue.appliedChanges}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Trial Status with ROI Conversion Trigger */}
          <TrialStatus 
            onUpgrade={() => trial.upgrade('normal')}
            engine={engine}
            keywordsIdentified={realKeywords}
          />
        </TabsContent>

        {/* Execution Tab */}
        <TabsContent value="execution" className="space-y-4">
          <ExecutionToggle 
            engine={engine} 
            onModeChange={handleModeChange}
          />
          
          <Card>
            <CardHeader>
              <CardTitle>Setări Execuție</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium">Funcții Disponibile</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${trial.canUseFeature('invisible') ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-sm">Invisible (Meta tags, JSON-LD, Alt-text)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${trial.canUseFeature('additive') ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-sm">Additive (FAQ, Tabele, Statistici)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${trial.canUseFeature('full_rewrite') ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-sm">Full Rewrite (Titluri, Descrieri)</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">Limitări Trial</h4>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p>• Maxim {trial.trialStatus?.maxPagesAllowed || 0} pagini modificate</p>
                    <p>• Contorul se consumă doar la aprobare</p>
                    <p>• Toate funcțiile sunt vizibile în strategie</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approval Tab */}
        <TabsContent value="approval" className="space-y-4">
          <ApprovalList 
            engine={engine}
            onApprovalComplete={handleApprovalComplete}
            onRejectionComplete={handleRejectionComplete}
          />
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Setări Avansate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Setările avansate vor fi disponibile în curând, inclusiv:
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Configurare frecvență scanare</li>
                <li>• Setări personalizate pentru fiecare tip de optimizare</li>
                <li>• Integrare cu CMS-uri specifice</li>
                <li>• Export/Import configurări</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
