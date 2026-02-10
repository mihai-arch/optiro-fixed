import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { OptimizationEngine, PendingChange } from '@/lib/OptimizationEngine';
import { TrialManager } from '@/lib/trial-manager';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye, 
  AlertTriangle,
  FileText,
  Tag,
  Image,
  Code,
  Type,
  Zap
} from 'lucide-react';

interface ApprovalListProps {
  engine: OptimizationEngine;
  onApprovalComplete?: (changeId: string) => void;
  onRejectionComplete?: (changeId: string) => void;
}

export function ApprovalList({ engine, onApprovalComplete, onRejectionComplete }: ApprovalListProps) {
  const [approvalQueue, setApprovalQueue] = useState(engine.getApprovalQueue());
  const [processingChanges, setProcessingChanges] = useState<Set<string>>(new Set());
  const [selectedChange, setSelectedChange] = useState<PendingChange | null>(null);

  const trialManager = TrialManager.getInstance();
  const trialStatus = trialManager.getTrialStatus();

  useEffect(() => {
    const interval = setInterval(() => {
      setApprovalQueue(engine.getApprovalQueue());
    }, 2000);

    return () => clearInterval(interval);
  }, [engine]);

  const handleApprove = async (changeId: string) => {
    setProcessingChanges(prev => new Set(prev).add(changeId));
    
    try {
      const result = await engine.approveChange(changeId);
      
      if (result.success) {
        setApprovalQueue(engine.getApprovalQueue());
        onApprovalComplete?.(changeId);
      } else {
        alert(`Eroare la aprobare: ${result.reason}`);
      }
    } catch (error) {
      console.error('Approval error:', error);
      alert('A apărut o eroare la aprobarea modificării.');
    } finally {
      setProcessingChanges(prev => {
        const newSet = new Set(prev);
        newSet.delete(changeId);
        return newSet;
      });
    }
  };

  const handleReject = (changeId: string) => {
    const result = engine.rejectChange(changeId);
    
    if (result.success) {
      setApprovalQueue(engine.getApprovalQueue());
      onRejectionComplete?.(changeId);
    } else {
      alert(`Eroare la respingere: ${result.reason}`);
    }
  };

  const getChangeIcon = (type: PendingChange['type']) => {
    switch (type) {
      case 'title':
        return <Type className="w-4 h-4" />;
      case 'description':
        return <FileText className="w-4 h-4" />;
      case 'meta_tag':
        return <Tag className="w-4 h-4" />;
      case 'alt_text':
        return <Image className="w-4 h-4" />;
      case 'json_ld':
        return <Code className="w-4 h-4" />;
      case 'content_section':
        return <FileText className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getChangeTypeLabel = (type: PendingChange['type']) => {
    switch (type) {
      case 'title':
        return 'Titlu';
      case 'description':
        return 'Meta Descriere';
      case 'meta_tag':
        return 'Meta Tag';
      case 'alt_text':
        return 'Alt Text';
      case 'json_ld':
        return 'JSON-LD Schema';
      case 'content_section':
        return 'Secțiune Conținut';
      default:
        return type;
    }
  };

  const getLevelBadge = (level: 1 | 2 | 3) => {
    const variants = {
      1: 'secondary',
      2: 'default', 
      3: 'destructive'
    } as const;

    const labels = {
      1: 'Invisible',
      2: 'Additive',
      3: 'Full Rewrite'
    };

    return (
      <Badge variant={variants[level]} className="text-xs">
        {labels[level]}
      </Badge>
    );
  };

  const pendingChanges = approvalQueue.changes.filter(c => c.status === 'pending');
  const appliedChanges = approvalQueue.changes.filter(c => c.status === 'applied');
  const rejectedChanges = approvalQueue.changes.filter(c => c.status === 'rejected');

  if (pendingChanges.length === 0 && appliedChanges.length === 0 && rejectedChanges.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-primary" />
            Lista de Aprobări
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <Clock className="h-4 w-4" />
            <AlertDescription>
              Nu există modificări în așteptare. Generează optimizări SEO pentru a vedea 
              modificările propuse aici.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{pendingChanges.length}</div>
            <div className="text-xs text-muted-foreground">În Așteptare</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{appliedChanges.length}</div>
            <div className="text-xs text-muted-foreground">Aplicate</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{rejectedChanges.length}</div>
            <div className="text-xs text-muted-foreground">Respins</div>
          </CardContent>
        </Card>
      </div>

      {/* Trial Warning */}
      {trialStatus?.isActive && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Atenție:</strong> Ai <span className="font-semibold">
              {trialStatus.maxPagesAllowed - trialStatus.pagesModified} pagini
            </span> rămase în trial. Contorul se consumă doar la aprobarea efectivă.
          </AlertDescription>
        </Alert>
      )}

      {/* Pending Changes */}
      {pendingChanges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-600" />
              Modificări în Așteptare ({pendingChanges.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              <div className="space-y-4">
                {pendingChanges.map((change) => (
                  <Card key={change.id} className="border-yellow-200">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {getChangeIcon(change.type)}
                          <span className="font-medium">
                            {getChangeTypeLabel(change.type)}
                          </span>
                          {getLevelBadge(change.level)}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {new Date(change.createdAt).toLocaleTimeString('ro-RO')}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        {/* Before vs After */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-muted-foreground">
                              Înainte (Current)
                            </div>
                            <div className="p-2 bg-red-50 border border-red-200 rounded text-sm">
                              {change.beforeContent || (
                                <span className="text-muted-foreground italic">
                                  Nu există conținut actual
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-muted-foreground">
                              După (Propus)
                            </div>
                            <div className="p-2 bg-green-50 border border-green-200 rounded text-sm">
                              {typeof change.afterContent === 'string' 
                                ? change.afterContent 
                                : JSON.stringify(change.afterContent, null, 2)
                              }
                            </div>
                          </div>
                        </div>

                        {/* Reason */}
                        <div className="space-y-1">
                          <div className="text-xs font-medium text-muted-foreground">
                            Motiv
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {change.reason}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            onClick={() => handleApprove(change.id)}
                            disabled={processingChanges.has(change.id)}
                            className="flex-1"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            {processingChanges.has(change.id) ? 'Se procesează...' : 'Aprobă'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReject(change.id)}
                            className="flex-1"
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Respinge
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedChange(change)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Applied Changes */}
      {appliedChanges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Modificări Aplicate ({appliedChanges.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              <div className="space-y-2">
                {appliedChanges.map((change) => (
                  <div key={change.id} className="flex items-center justify-between p-2 bg-green-50 rounded">
                    <div className="flex items-center gap-2">
                      {getChangeIcon(change.type)}
                      <span className="text-sm">{getChangeTypeLabel(change.type)}</span>
                      {getLevelBadge(change.level)}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {change.appliedAt && new Date(change.appliedAt).toLocaleTimeString('ro-RO')}
                      </Badge>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
