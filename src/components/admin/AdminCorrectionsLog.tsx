import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FileText, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { AdminCorrection } from '@/hooks/useAdmin';

interface AdminCorrectionsLogProps {
  corrections: AdminCorrection[];
}

export const AdminCorrectionsLog = ({ corrections }: AdminCorrectionsLogProps) => {
  const getCorrectionTypeBadge = (type: string) => {
    const typeConfig = {
      stock_reinject: { label: 'Réinjection de stock', variant: 'default' as const },
      status_correction: { label: 'Correction de statut', variant: 'secondary' as const },
      order_history_update: { label: 'Mise à jour historique', variant: 'outline' as const },
    };

    return typeConfig[type as keyof typeof typeConfig] || { 
      label: type, 
      variant: 'secondary' as const 
    };
  };

  const formatChanges = (previous: any, newValues: any) => {
    if (!previous || !newValues) return 'N/A';

    const changes = [];
    
    if (previous.status !== newValues.status) {
      changes.push(`Statut: ${previous.status} → ${newValues.status}`);
    }
    
    if (newValues.stock_adjustment) {
      changes.push(`Stock: +${newValues.stock_adjustment} unités`);
    }

    return changes.length > 0 ? changes.join(', ') : 'Aucun changement détaillé';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Journal des Corrections
        </CardTitle>
        <CardDescription>
          Historique complet de toutes les corrections administratives avec traçabilité
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 text-blue-800">
            <Clock className="h-4 w-4" />
            <span className="font-medium">Transparence totale</span>
          </div>
          <p className="text-sm text-blue-700 mt-1">
            Toutes les corrections sont automatiquement enregistrées avec horodatage 
            pour assurer une traçabilité complète des interventions administratives.
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Commande</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Raison</TableHead>
              <TableHead>Modifications</TableHead>
              <TableHead>Commentaire</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {corrections.map((correction) => {
              const typeBadge = getCorrectionTypeBadge(correction.correction_type);
              const changes = formatChanges(correction.previous_values, correction.new_values);

              return (
                <TableRow key={correction.id}>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(correction.created_at), 'dd MMM yyyy', { locale: fr })}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(correction.created_at), 'HH:mm:ss')}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {correction.order_id.slice(0, 8)}...
                  </TableCell>
                  <TableCell>
                    <Badge variant={typeBadge.variant}>
                      {typeBadge.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs">
                      <p className="text-sm">{correction.reason}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded max-w-xs">
                      {changes}
                    </div>
                  </TableCell>
                  <TableCell>
                    {correction.internal_comment ? (
                      <div className="text-sm text-gray-600 max-w-xs">
                        {correction.internal_comment}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {corrections.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucune correction enregistrée</p>
            <p className="text-sm">Les corrections administratives apparaîtront ici</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};