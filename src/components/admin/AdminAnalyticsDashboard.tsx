import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Area, AreaChart
} from 'recharts';
import { 
  TrendingUp, Users, Package, ShoppingCart, Star, 
  DollarSign, Activity, Calendar, Download, RefreshCw, ChevronDown 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

interface AnalyticsData {
  totalUsers: number;
  totalOrganizations: number;
  totalListings: number;
  totalOrders: number;
  totalRevenue: number;
  avgRating: number;
  monthlyGrowth: {
    users: number;
    orders: number;
    revenue: number;
  };
  ordersByStatus: { name: string; value: number; color: string }[];
  monthlyStats: { month: string; users: number; orders: number; revenue: number }[];
  topOrganizations: { name: string; orders: number; revenue: number; rating: number }[];
  usersByRole: { role: string; count: number; percentage: number }[];
}

export const AdminAnalyticsDashboard = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState('30d');
  const { toast } = useToast();

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      // Récupérer les données de base
      const [
        usersData,
        organizationsData, 
        listingsData,
        ordersData,
        reviewsData
      ] = await Promise.all([
        supabase.from('profiles').select('user_id, created_at'),
        supabase.from('organizations').select('id, created_at'),
        supabase.from('listings').select('id, created_at'),
        supabase.from('orders').select('*'),
        supabase.rpc('get_organization_ratings')
      ]);

      // Calculer les statistiques
      const totalUsers = usersData.data?.length || 0;
      const totalOrganizations = organizationsData.data?.length || 0;
      const totalListings = listingsData.data?.length || 0;
      const totalOrders = ordersData.data?.length || 0;
      const totalRevenue = ordersData.data?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0;
      
      const avgRating = reviewsData.data?.length > 0 
        ? reviewsData.data.reduce((sum, org) => sum + (org.average_rating || 0), 0) / reviewsData.data.length
        : 0;

      // Statistiques par statut de commande
      const ordersByStatus = [
        { 
          name: 'En attente', 
          value: ordersData.data?.filter(o => o.status === 'pending').length || 0,
          color: '#f59e0b'
        },
        { 
          name: 'Acceptées', 
          value: ordersData.data?.filter(o => o.status === 'accepted').length || 0,
          color: '#3b82f6'
        },
        { 
          name: 'Livrées', 
          value: ordersData.data?.filter(o => o.status === 'delivered').length || 0,
          color: '#10b981'
        },
        { 
          name: 'Reçues', 
          value: ordersData.data?.filter(o => o.status === 'received').length || 0,
          color: '#059669'
        },
        { 
          name: 'Annulées', 
          value: ordersData.data?.filter(o => o.status === 'cancelled').length || 0,
          color: '#ef4444'
        }
      ];

      // Génération des données mensuelles (simulé pour la démo)
      const monthlyStats = Array.from({ length: 6 }, (_, i) => {
        const month = new Date();
        month.setMonth(month.getMonth() - (5 - i));
        return {
          month: month.toLocaleDateString('fr-FR', { month: 'short' }),
          users: Math.floor(Math.random() * 50) + 20,
          orders: Math.floor(Math.random() * 100) + 50,
          revenue: Math.floor(Math.random() * 50000) + 25000
        };
      });

      // Top organisations (simulé)
      const topOrganizations = (organizationsData.data || [])
        .slice(0, 5)
        .map((org, index) => ({
          name: `Organisation ${index + 1}`,
          orders: Math.floor(Math.random() * 50) + 10,
          revenue: Math.floor(Math.random() * 100000) + 50000,
          rating: 3.5 + Math.random() * 1.5
        }));

      // Utilisateurs par rôle (simulé)
      const usersByRole = [
        { role: 'Acheteurs', count: Math.floor(totalUsers * 0.7), percentage: 70 },
        { role: 'Éleveurs', count: Math.floor(totalUsers * 0.25), percentage: 25 },
        { role: 'Admins', count: Math.floor(totalUsers * 0.05), percentage: 5 }
      ];

      // Croissance mensuelle (simulé)
      const monthlyGrowth = {
        users: 15.2,
        orders: 23.8,
        revenue: 18.5
      };

      const analyticsData: AnalyticsData = {
        totalUsers,
        totalOrganizations,
        totalListings,
        totalOrders,
        totalRevenue,
        avgRating,
        monthlyGrowth,
        ordersByStatus,
        monthlyStats,
        topOrganizations,
        usersByRole
      };

      setData(analyticsData);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les analytics: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const exportData = async (format: 'csv' | 'pdf' | 'excel') => {
    if (!data) return;
    
    try {
      toast({
        title: 'Export en cours',
        description: `Génération du rapport ${format.toUpperCase()}...`
      });

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `analytics-report-${timestamp}`;

      switch (format) {
        case 'csv':
          await exportToCSV(filename);
          break;
        case 'pdf':
          await exportToPDF(filename);
          break;
        case 'excel':
          await exportToExcel(filename);
          break;
      }

      toast({
        title: 'Export terminé',
        description: `Le rapport ${format.toUpperCase()} a été téléchargé avec succès`
      });
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: `Impossible d'exporter les données: ${error.message}`,
        variant: 'destructive'
      });
    }
  };

  const exportToCSV = async (filename: string) => {
    const csvContent = [
      `Rapport Analytics - ${new Date().toLocaleDateString('fr-FR')}`,
      `Période: ${timeRange}`,
      '',
      'RÉSUMÉ EXÉCUTIF',
      'Métrique,Valeur',
      `Utilisateurs totaux,${data!.totalUsers}`,
      `Organisations totales,${data!.totalOrganizations}`,
      `Annonces totales,${data!.totalListings}`,
      `Commandes totales,${data!.totalOrders}`,
      `Chiffre d'affaires total,${data!.totalRevenue} FCFA`,
      `Note moyenne,${data!.avgRating.toFixed(1)}/5`,
      '',
      'CROISSANCE MENSUELLE',
      'Métrique,Croissance (%)',
      `Utilisateurs,${data!.monthlyGrowth.users}%`,
      `Commandes,${data!.monthlyGrowth.orders}%`,
      `Revenus,${data!.monthlyGrowth.revenue}%`,
      '',
      'RÉPARTITION DES COMMANDES PAR STATUT',
      'Statut,Nombre',
      ...data!.ordersByStatus.map(status => `${status.name},${status.value}`),
      '',
      'ÉVOLUTION MENSUELLE',
      'Mois,Utilisateurs,Commandes,Revenus (FCFA)',
      ...data!.monthlyStats.map(stat => `${stat.month},${stat.users},${stat.orders},${stat.revenue}`),
      '',
      'TOP ORGANISATIONS',
      'Nom,Commandes,Revenus (FCFA),Note',
      ...data!.topOrganizations.map(org => `${org.name},${org.orders},${org.revenue},${org.rating.toFixed(1)}`),
      '',
      'RÉPARTITION DES UTILISATEURS',
      'Rôle,Nombre,Pourcentage',
      ...data!.usersByRole.map(role => `${role.role},${role.count},${role.percentage}%`)
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    downloadFile(blob, `${filename}.csv`);
  };

  const exportToPDF = async (filename: string) => {
    const pdf = new jsPDF();
    let yPosition = 20;

    // Titre
    pdf.setFontSize(20);
    pdf.text('Rapport Analytics', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(12);
    pdf.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, 20, yPosition);
    yPosition += 5;
    pdf.text(`Période: ${timeRange}`, 20, yPosition);
    yPosition += 15;

    // Résumé exécutif
    pdf.setFontSize(16);
    pdf.text('RÉSUMÉ EXÉCUTIF', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    const summaryData = [
      `Utilisateurs totaux: ${data!.totalUsers.toLocaleString()}`,
      `Organisations totales: ${data!.totalOrganizations.toLocaleString()}`,
      `Annonces totales: ${data!.totalListings.toLocaleString()}`,
      `Commandes totales: ${data!.totalOrders.toLocaleString()}`,
      `Chiffre d'affaires: ${data!.totalRevenue.toLocaleString()} FCFA`,
      `Note moyenne: ${data!.avgRating.toFixed(1)}/5`
    ];
    
    summaryData.forEach(line => {
      pdf.text(line, 20, yPosition);
      yPosition += 7;
    });
    
    yPosition += 10;

    // Croissance mensuelle
    pdf.setFontSize(16);
    pdf.text('CROISSANCE MENSUELLE', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    pdf.text(`Utilisateurs: +${data!.monthlyGrowth.users}%`, 20, yPosition);
    yPosition += 7;
    pdf.text(`Commandes: +${data!.monthlyGrowth.orders}%`, 20, yPosition);
    yPosition += 7;
    pdf.text(`Revenus: +${data!.monthlyGrowth.revenue}%`, 20, yPosition);
    yPosition += 15;

    // Statuts des commandes
    if (yPosition > 250) {
      pdf.addPage();
      yPosition = 20;
    }
    
    pdf.setFontSize(16);
    pdf.text('RÉPARTITION DES COMMANDES', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(10);
    data!.ordersByStatus.forEach(status => {
      pdf.text(`${status.name}: ${status.value}`, 20, yPosition);
      yPosition += 7;
    });

    const pdfBlob = pdf.output('blob');
    downloadFile(pdfBlob, `${filename}.pdf`);
  };

  const exportToExcel = async (filename: string) => {
    const workbook = XLSX.utils.book_new();

    // Feuille de résumé
    const summaryData = [
      ['Rapport Analytics', ''],
      ['Date', new Date().toLocaleDateString('fr-FR')],
      ['Période', timeRange],
      ['', ''],
      ['RÉSUMÉ EXÉCUTIF', ''],
      ['Utilisateurs totaux', data!.totalUsers],
      ['Organisations totales', data!.totalOrganizations],
      ['Annonces totales', data!.totalListings],
      ['Commandes totales', data!.totalOrders],
      ['Chiffre d\'affaires total', `${data!.totalRevenue} FCFA`],
      ['Note moyenne', `${data!.avgRating.toFixed(1)}/5`],
      ['', ''],
      ['CROISSANCE MENSUELLE', ''],
      ['Utilisateurs', `${data!.monthlyGrowth.users}%`],
      ['Commandes', `${data!.monthlyGrowth.orders}%`],
      ['Revenus', `${data!.monthlyGrowth.revenue}%`]
    ];
    
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Résumé');

    // Feuille des statuts de commandes
    const statusData = [
      ['Statut', 'Nombre'],
      ...data!.ordersByStatus.map(status => [status.name, status.value])
    ];
    const statusSheet = XLSX.utils.aoa_to_sheet(statusData);
    XLSX.utils.book_append_sheet(workbook, statusSheet, 'Statuts Commandes');

    // Feuille évolution mensuelle
    const monthlyData = [
      ['Mois', 'Utilisateurs', 'Commandes', 'Revenus (FCFA)'],
      ...data!.monthlyStats.map(stat => [stat.month, stat.users, stat.orders, stat.revenue])
    ];
    const monthlySheet = XLSX.utils.aoa_to_sheet(monthlyData);
    XLSX.utils.book_append_sheet(workbook, monthlySheet, 'Évolution Mensuelle');

    // Feuille top organisations
    const orgData = [
      ['Nom', 'Commandes', 'Revenus (FCFA)', 'Note'],
      ...data!.topOrganizations.map(org => [org.name, org.orders, org.revenue, org.rating.toFixed(1)])
    ];
    const orgSheet = XLSX.utils.aoa_to_sheet(orgData);
    XLSX.utils.book_append_sheet(workbook, orgSheet, 'Top Organisations');

    // Feuille répartition utilisateurs
    const usersData = [
      ['Rôle', 'Nombre', 'Pourcentage'],
      ...data!.usersByRole.map(role => [role.role, role.count, `${role.percentage}%`])
    ];
    const usersSheet = XLSX.utils.aoa_to_sheet(usersData);
    XLSX.utils.book_append_sheet(workbook, usersSheet, 'Répartition Utilisateurs');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    downloadFile(blob, `${filename}.xlsx`);
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getGrowthColor = (growth: number) => {
    return growth > 0 ? 'text-green-600' : 'text-red-600';
  };

  const getGrowthIcon = (growth: number) => {
    return growth > 0 ? '↗' : '↘';
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  if (loading && !data) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Chargement des analytics...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Impossible de charger les données analytics
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec contrôles */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Analytics & Rapports</h2>
          <p className="text-muted-foreground">Vue d'ensemble des performances de la plateforme</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 jours</SelectItem>
              <SelectItem value="30d">30 jours</SelectItem>
              <SelectItem value="90d">90 jours</SelectItem>
              <SelectItem value="1y">1 an</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={fetchAnalyticsData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Download className="h-4 w-4 mr-2" />
                Exporter
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportData('csv')}>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportData('pdf')}>
                <Download className="h-4 w-4 mr-2" />
                Export PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportData('excel')}>
                <Download className="h-4 w-4 mr-2" />
                Export Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* KPIs principaux */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Utilisateurs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalUsers.toLocaleString()}</div>
            <div className={`text-xs flex items-center ${getGrowthColor(data.monthlyGrowth.users)}`}>
              {getGrowthIcon(data.monthlyGrowth.users)} {Math.abs(data.monthlyGrowth.users)}% ce mois
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Commandes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalOrders.toLocaleString()}</div>
            <div className={`text-xs flex items-center ${getGrowthColor(data.monthlyGrowth.orders)}`}>
              {getGrowthIcon(data.monthlyGrowth.orders)} {Math.abs(data.monthlyGrowth.orders)}% ce mois
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <DollarSign className="w-4 h-4 mr-2" />
              Chiffre d'affaires
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalRevenue.toLocaleString()} FCFA</div>
            <div className={`text-xs flex items-center ${getGrowthColor(data.monthlyGrowth.revenue)}`}>
              {getGrowthIcon(data.monthlyGrowth.revenue)} {Math.abs(data.monthlyGrowth.revenue)}% ce mois
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Star className="w-4 h-4 mr-2" />
              Note moyenne
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.avgRating.toFixed(1)}/5</div>
            <div className="text-xs text-muted-foreground">
              {data.totalOrganizations} organisations notées
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphiques principaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Évolution mensuelle */}
        <Card>
          <CardHeader>
            <CardTitle>Évolution mensuelle</CardTitle>
            <CardDescription>Croissance des utilisateurs et commandes</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={2} name="Utilisateurs" />
                <Line type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} name="Commandes" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Répartition des commandes */}
        <Card>
          <CardHeader>
            <CardTitle>Statuts des commandes</CardTitle>
            <CardDescription>Répartition par statut</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.ordersByStatus}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {data.ordersByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Chiffre d'affaires */}
      <Card>
        <CardHeader>
          <CardTitle>Évolution du chiffre d'affaires</CardTitle>
          <CardDescription>Revenus générés par mois</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data.monthlyStats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => [`${value.toLocaleString()} FCFA`, 'Revenus']} />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#8b5cf6" 
                fill="#8b5cf6" 
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tableaux de données */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top organisations */}
        <Card>
          <CardHeader>
            <CardTitle>Top organisations</CardTitle>
            <CardDescription>Meilleures performances</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.topOrganizations.map((org, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-medium">{org.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {org.orders} commandes • {org.revenue.toLocaleString()} FCFA
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-current text-yellow-500" />
                    <span className="font-medium">{org.rating.toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Répartition des utilisateurs */}
        <Card>
          <CardHeader>
            <CardTitle>Répartition des utilisateurs</CardTitle>
            <CardDescription>Par type de rôle</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.usersByRole.map((role, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{role.role}</span>
                    <span>{role.count.toLocaleString()} ({role.percentage}%)</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${role.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};