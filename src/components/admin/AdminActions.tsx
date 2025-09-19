import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Download, Database, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AdminActionsProps {
  onRefresh: () => Promise<void>;
  totalOrders: number;
  problemOrders: number;
  totalCorrections: number;
}

export const AdminActions = ({ 
  onRefresh, 
  totalOrders, 
  problemOrders, 
  totalCorrections 
}: AdminActionsProps) => {
  const [refreshing, setRefreshing] = useState(false);
  const { toast } = useToast();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
      toast({
        title: "Données actualisées",
        description: "Toutes les données ont été rechargées avec succès"
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'actualiser les données",
        variant: "destructive"
      });
    } finally {
      setRefreshing(false);
    }
  };

  const exportData = () => {
    // Fonctionnalité d'export pour plus tard
    toast({
      title: "Export",
      description: "Fonctionnalité d'export bientôt disponible"
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Actions système */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Actions Système
          </CardTitle>
          <CardDescription>
            Opérations de maintenance et gestion des données
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-full"
            variant="outline"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Actualisation...' : 'Actualiser les Données'}
          </Button>
          
          <Button
            onClick={exportData}
            variant="secondary"
            className="w-full"
          >
            <Download className="h-4 w-4 mr-2" />
            Exporter les Données
          </Button>
        </CardContent>
      </Card>

      {/* Résumé rapide */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Résumé Système
          </CardTitle>
          <CardDescription>
            Vue d'ensemble rapide des métriques clés
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Commandes totales</span>
            <Badge variant="outline" className="text-lg px-3">
              {totalOrders}
            </Badge>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Problèmes détectés</span>
            <Badge 
              variant={problemOrders > 0 ? "destructive" : "secondary"} 
              className="text-lg px-3"
            >
              {problemOrders}
            </Badge>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Corrections appliquées</span>
            <Badge variant="outline" className="text-lg px-3">
              {totalCorrections}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};