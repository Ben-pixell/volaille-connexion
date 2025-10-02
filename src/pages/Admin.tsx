import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useAdmin } from '@/hooks/useAdmin';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Eye, Settings, FileText, ShieldCheck, ArrowLeft } from 'lucide-react';
import { AdminOrdersTable } from '@/components/admin/AdminOrdersTable';
import { AdminStockSupervision } from '@/components/admin/AdminStockSupervision';
import { AdminCorrectionsLog } from '@/components/admin/AdminCorrectionsLog';
import { OrderCorrectionModal } from '@/components/admin/OrderCorrectionModal';
import { AdminActions } from '@/components/admin/AdminActions';
import { AdminUserManagement } from '@/components/admin/AdminUserManagement';
import { AdminPasswordManagement } from '@/components/admin/AdminPasswordManagement';
import { AutomationManager } from '@/components/admin/AutomationManager';
import { AdminReviewModeration } from '@/components/admin/AdminReviewModeration';
import { AdminOrganizationManagement } from '@/components/admin/AdminOrganizationManagement';
import { AdminAnalyticsDashboard } from '@/components/admin/AdminAnalyticsDashboard';
import { AdminMonitoringDashboard } from '@/components/admin/AdminMonitoringDashboard';
import AdminPaymentValidation from '@/components/admin/AdminPaymentValidation';
import { AdminAISettings } from '@/components/admin/AdminAISettings';

const Admin = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRoles();
  const { orders, corrections, loading, refetch, exportData } = useAdmin();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user || !isAdmin()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-96">
          <CardHeader className="text-center">
            <ShieldCheck className="w-16 h-16 mx-auto text-destructive mb-4" />
            <CardTitle>Accès Restreint</CardTitle>
            <CardDescription>
              Cette page est réservée aux administrateurs.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const problemOrders = orders.filter(order => order.potential_issue);
  const totalCorrections = corrections.length;

  const handleCorrectOrder = (order: any) => {
    setSelectedOrder(order);
    setCorrectionModalOpen(true);
  };

  const handleRefresh = async () => {
    await refetch();
  };

  // Extend the refresh function to include exportData
  const refreshWithExport = Object.assign(handleRefresh, { exportData });

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 space-y-6">
        <header className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Administration</h1>
            <p className="text-muted-foreground">
              Supervision des commandes, stocks et corrections système
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour au Dashboard
          </Button>
        </header>

        {/* Alertes de problèmes */}
        {problemOrders.length > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>{problemOrders.length} commande(s)</strong> nécessitent votre attention.
            </AlertDescription>
          </Alert>
        )}

        {/* Statistiques rapides */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Commandes Totales</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Problèmes Détectés</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{problemOrders.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Corrections Effectuées</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCorrections}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Stocks Négatifs</CardTitle>
              <FileText className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {orders.filter(o => o.stock_available && o.stock_available < 0).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions d'administration */}
        <AdminActions
          onRefresh={refreshWithExport}
          totalOrders={orders.length}
          problemOrders={problemOrders.length}
          totalCorrections={totalCorrections}
        />

        {/* Contenu principal avec onglets */}
        <Tabs defaultValue="orders" className="space-y-4">
          <div className="overflow-x-auto">
            <TabsList className="inline-flex h-auto min-w-full w-max p-1 gap-1">
              <TabsTrigger value="orders" className="relative flex-shrink-0 px-3 py-2">
                Commandes
                {problemOrders.length > 0 && (
                  <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs">
                    {problemOrders.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="stocks" className="flex-shrink-0 px-3 py-2">Stocks</TabsTrigger>
              <TabsTrigger value="monitoring" className="flex-shrink-0 px-3 py-2">Monitoring</TabsTrigger>
              <TabsTrigger value="analytics" className="flex-shrink-0 px-3 py-2">Analytics</TabsTrigger>
              <TabsTrigger value="organizations" className="flex-shrink-0 px-3 py-2">Organisations</TabsTrigger>
              <TabsTrigger value="reviews" className="flex-shrink-0 px-3 py-2">Avis</TabsTrigger>
              <TabsTrigger value="corrections" className="flex-shrink-0 px-3 py-2">Corrections</TabsTrigger>
              <TabsTrigger value="users" className="flex-shrink-0 px-3 py-2">Utilisateurs</TabsTrigger>
              <TabsTrigger value="security" className="flex-shrink-0 px-3 py-2">Sécurité</TabsTrigger>
              <TabsTrigger value="payments" className="flex-shrink-0 px-3 py-2">Paiements</TabsTrigger>
              <TabsTrigger value="automation" className="flex-shrink-0 px-3 py-2">Automatisation</TabsTrigger>
              <TabsTrigger value="ai" className="flex-shrink-0 px-3 py-2">Assistant IA</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="orders" className="space-y-4">
            <AdminOrdersTable 
              orders={orders} 
              onCorrectOrder={handleCorrectOrder}
              onRefresh={handleRefresh}
            />
          </TabsContent>

          <TabsContent value="stocks" className="space-y-4">
            <AdminStockSupervision orders={orders} />
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-4">
            <AdminMonitoringDashboard />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <AdminAnalyticsDashboard />
          </TabsContent>

          <TabsContent value="organizations" className="space-y-4">
            <AdminOrganizationManagement />
          </TabsContent>

          <TabsContent value="reviews" className="space-y-4">
            <AdminReviewModeration />
          </TabsContent>

          <TabsContent value="corrections" className="space-y-4">
            <AdminCorrectionsLog 
              corrections={corrections} 
              onRefresh={handleRefresh}
              loading={loading}
            />
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <AdminUserManagement />
          </TabsContent>

          <TabsContent value="security" className="space-y-4">
            <AdminPasswordManagement />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
            <AdminPaymentValidation />
          </TabsContent>

          <TabsContent value="automation" className="space-y-4">
            <AutomationManager />
          </TabsContent>

          <TabsContent value="ai" className="space-y-4">
            <AdminAISettings />
          </TabsContent>
        </Tabs>

        {/* Modal de correction */}
        <OrderCorrectionModal
          order={selectedOrder}
          open={correctionModalOpen}
          onOpenChange={setCorrectionModalOpen}
        />
      </div>
    </div>
  );
};

export default Admin;