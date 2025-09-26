import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Clock, User, Settings, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { AdminOrder } from '@/hooks/useAdmin';

interface OrderHistoryModalProps {
  order: AdminOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

interface AuditLog {
  id: string;
  created_at: string;
  action_type: string;
  old_values: any;
  new_values: any;
  user_id: string;
  severity: string;
  metadata: any;
}

interface Correction {
  id: string;
  created_at: string;
  correction_type: string;
  previous_values: any;
  new_values: any;
  reason: string;
  internal_comment: string;
  admin_id: string;
}

export const OrderHistoryModal = ({ order, isOpen, onClose }: OrderHistoryModalProps) => {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && order) {
      loadHistory();
    }
  }, [isOpen, order]);

  const loadHistory = async () => {
    if (!order) return;
    
    setLoading(true);
    try {
      // Récupérer l'historique depuis les logs d'audit
      const { data: auditLogs, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'orders')
        .eq('record_id', order.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Récupérer les corrections admin
      const { data: corrections, error: correctionsError } = await supabase
        .from('admin_corrections')
        .select('*')
        .eq('order_id', order.id)
        .order('created_at', { ascending: false });

      if (correctionsError) {
        console.warn('Erreur corrections:', correctionsError);
      }

      setAuditLogs(auditLogs || []);
      setCorrections(corrections || []);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de récupérer l\'historique',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (actionType: string) => {
    if (actionType.includes('status')) return <Settings className="h-4 w-4" />;
    if (actionType.includes('correction')) return <AlertTriangle className="h-4 w-4" />;
    return <Clock className="h-4 w-4" />;
  };

  const getActionLabel = (actionType: string) => {
    const labels = {
      admin_order_status_change: 'Changement de statut',
      order_created: 'Commande créée',
      order_updated: 'Commande mise à jour',
      admin_correction: 'Correction admin'
    };
    return labels[actionType as keyof typeof labels] || actionType;
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      info: 'default',
      warning: 'secondary',
      error: 'destructive',
      critical: 'destructive'
    };
    return colors[severity as keyof typeof colors] || 'default';
  };

  if (!order) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Historique de la commande
          </DialogTitle>
          <DialogDescription>
            Commande #{order.id.slice(0, 8)}... - {order.listing_title}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {/* Informations de base */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Informations générales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Acheteur:</span> {order.buyer_name || order.buyer_username}
                  </div>
                  <div>
                    <span className="font-medium">Vendeur:</span> {order.seller_name}
                  </div>
                  <div>
                    <span className="font-medium">Montant:</span> {order.total_amount.toLocaleString()} FCFA
                  </div>
                  <div>
                    <span className="font-medium">Statut actuel:</span> 
                    <Badge className="ml-2">{order.status}</Badge>
                  </div>
                  <div>
                    <span className="font-medium">Créée le:</span> {format(new Date(order.created_at), 'dd MMM yyyy à HH:mm', { locale: fr })}
                  </div>
                  {order.potential_issue && (
                    <div>
                      <span className="font-medium">Problème:</span> 
                      <Badge variant="destructive" className="ml-2">{order.potential_issue}</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Corrections administratives */}
            {corrections.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" />
                    Corrections administratives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {corrections.map((correction) => (
                      <div key={correction.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="secondary">{correction.correction_type}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(correction.created_at), 'dd MMM yyyy à HH:mm', { locale: fr })}
                          </span>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="font-medium">Admin ID:</span> {correction.admin_id.slice(0, 8)}...
                          </div>
                          <div>
                            <span className="font-medium">Raison:</span> {correction.reason}
                          </div>
                          {correction.internal_comment && (
                            <div>
                              <span className="font-medium">Commentaire:</span> {correction.internal_comment}
                            </div>
                          )}
                          {correction.previous_values && (
                            <div>
                              <span className="font-medium">Valeurs précédentes:</span>
                              <pre className="bg-muted p-2 rounded text-xs mt-1">
                                {JSON.stringify(correction.previous_values, null, 2)}
                              </pre>
                            </div>
                          )}
                          {correction.new_values && (
                            <div>
                              <span className="font-medium">Nouvelles valeurs:</span>
                              <pre className="bg-muted p-2 rounded text-xs mt-1">
                                {JSON.stringify(correction.new_values, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Logs d'audit */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Journal des activités
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-4 text-muted-foreground">
                    Chargement de l'historique...
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    Aucun événement trouvé
                  </div>
                ) : (
                  <div className="space-y-4">
                    {auditLogs.map((log, index) => (
                      <div key={log.id}>
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            {getActionIcon(log.action_type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{getActionLabel(log.action_type)}</span>
                                <Badge variant={getSeverityColor(log.severity) as any}>
                                  {log.severity}
                                </Badge>
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {format(new Date(log.created_at), 'dd MMM yyyy à HH:mm', { locale: fr })}
                              </span>
                            </div>
                            
                            {log.old_values && (
                              <div className="mt-2 text-sm">
                                <span className="font-medium">Anciennes valeurs:</span>
                                <pre className="bg-muted p-2 rounded text-xs mt-1">
                                  {JSON.stringify(log.old_values, null, 2)}
                                </pre>
                              </div>
                            )}
                            
                            {log.new_values && (
                              <div className="mt-2 text-sm">
                                <span className="font-medium">Nouvelles valeurs:</span>
                                <pre className="bg-muted p-2 rounded text-xs mt-1">
                                  {JSON.stringify(log.new_values, null, 2)}
                                </pre>
                              </div>
                            )}

                            {log.metadata && Object.keys(log.metadata).length > 0 && (
                              <div className="mt-2 text-sm">
                                <span className="font-medium">Métadonnées:</span>
                                <pre className="bg-muted p-2 rounded text-xs mt-1">
                                  {JSON.stringify(log.metadata, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </div>
                        {index < auditLogs.length - 1 && <Separator className="mt-4" />}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};