import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Shield, AlertTriangle, Database, Clock, 
  RefreshCw, Download, Trash2, Eye, CheckCircle,
  Server, Activity, HardDrive, Users, Lock
} from 'lucide-react';
import { useMonitoring } from '@/hooks/useMonitoring';
import { useToast } from '@/hooks/use-toast';

export const AdminMonitoringDashboard = () => {
  const {
    auditLogs,
    securityAlerts,
    systemBackups,
    stats,
    loading,
    resolveAlert,
    triggerBackup,
    cleanupOldLogs,
    refetch
  } = useMonitoring();

  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterAction, setFilterAction] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'default' | 'destructive' | 'secondary' | 'outline'> = {
      info: 'default',
      warning: 'secondary',
      error: 'destructive',
      critical: 'destructive',
      low: 'default',
      medium: 'secondary', 
      high: 'destructive'
    };
    return <Badge variant={variants[severity] || 'default'}>{severity}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'destructive' | 'secondary' | 'outline'> = {
      pending: 'secondary',
      running: 'default',
      completed: 'default',
      failed: 'destructive'
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const filteredLogs = auditLogs.filter(log => {
    const matchesSeverity = filterSeverity === 'all' || log.severity === filterSeverity;
    const matchesAction = filterAction === 'all' || log.action_type.includes(filterAction);
    const matchesSearch = searchTerm === '' || 
      log.action_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.table_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.username?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSeverity && matchesAction && matchesSearch;
  });

  const filteredAlerts = securityAlerts.filter(alert => {
    return searchTerm === '' ||
      alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.alert_type.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Statistiques globales */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Activity className="w-4 h-4 mr-2" />
              Logs totaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalLogs.toLocaleString() || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Alertes critiques
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.criticalAlerts || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Shield className="w-4 h-4 mr-2" />
              Alertes non résolues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats?.unresolvedAlerts || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Database className="w-4 h-4 mr-2" />
              Backups réussis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.successfulBackups || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Dernier backup
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm">
              {stats?.lastBackupDate 
                ? new Date(stats.lastBackupDate).toLocaleDateString('fr-FR')
                : 'Aucun'
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions rapides */}
      <Card>
        <CardHeader>
          <CardTitle>Actions système</CardTitle>
          <CardDescription>
            Opérations de maintenance et gestion des données
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          
          <Button onClick={() => triggerBackup('critical_tables')} disabled={loading}>
            <Database className="h-4 w-4 mr-2" />
            Backup critique
          </Button>
          
          <Button onClick={() => triggerBackup('full')} disabled={loading} variant="outline">
            <HardDrive className="h-4 w-4 mr-2" />
            Backup complet
          </Button>
          
          <Button onClick={cleanupOldLogs} disabled={loading} variant="outline">
            <Trash2 className="h-4 w-4 mr-2" />
            Nettoyer les logs
          </Button>
        </CardContent>
      </Card>

      {/* Onglets de monitoring */}
      <Tabs defaultValue="logs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="logs">Logs d'audit</TabsTrigger>
          <TabsTrigger value="alerts">Alertes de sécurité</TabsTrigger>
          <TabsTrigger value="backups">Backups système</TabsTrigger>
        </TabsList>

        <TabsContent value="logs" className="space-y-4">
          {/* Filtres pour les logs */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Rechercher</Label>
                  <Input
                    placeholder="Action, table, utilisateur..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Sévérité</Label>
                  <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="warning">Avertissement</SelectItem>
                      <SelectItem value="error">Erreur</SelectItem>
                      <SelectItem value="critical">Critique</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Type d'action</Label>
                  <Select value={filterAction} onValueChange={setFilterAction}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes</SelectItem>
                      <SelectItem value="login">Connexions</SelectItem>
                      <SelectItem value="order">Commandes</SelectItem>
                      <SelectItem value="profile">Profils</SelectItem>
                      <SelectItem value="backup">Backups</SelectItem>
                      <SelectItem value="security">Sécurité</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end">
                  <Button variant="outline" onClick={() => {
                    setSearchTerm('');
                    setFilterSeverity('all');
                    setFilterAction('all');
                  }}>
                    Réinitialiser
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tableau des logs */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date/Heure</TableHead>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Table</TableHead>
                    <TableHead>Sévérité</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        {new Date(log.created_at).toLocaleString('fr-FR')}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{log.full_name || 'Système'}</div>
                          <div className="text-sm text-muted-foreground">
                            @{log.username || 'system'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {log.action_type}
                        </code>
                      </TableCell>
                      <TableCell>{log.table_name || 'N/A'}</TableCell>
                      <TableCell>{getSeverityBadge(log.severity)}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedLog(log)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Voir
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Détails du log d'audit</DialogTitle>
                              <DialogDescription>
                                {log.action_type} - {new Date(log.created_at).toLocaleString('fr-FR')}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div><span className="font-medium">ID:</span> {log.id}</div>
                                <div><span className="font-medium">Sévérité:</span> {getSeverityBadge(log.severity)}</div>
                                <div><span className="font-medium">Table:</span> {log.table_name || 'N/A'}</div>
                                <div><span className="font-medium">Enregistrement:</span> {log.record_id || 'N/A'}</div>
                                <div><span className="font-medium">IP:</span> {log.ip_address || 'N/A'}</div>
                                <div><span className="font-medium">Session:</span> {log.session_id || 'N/A'}</div>
                              </div>
                              
                              {log.old_values && (
                                <div>
                                  <h4 className="font-medium mb-2">Anciennes valeurs</h4>
                                  <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                                    {JSON.stringify(log.old_values, null, 2)}
                                  </pre>
                                </div>
                              )}
                              
                              {log.new_values && (
                                <div>
                                  <h4 className="font-medium mb-2">Nouvelles valeurs</h4>
                                  <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                                    {JSON.stringify(log.new_values, null, 2)}
                                  </pre>
                                </div>
                              )}
                              
                              {log.metadata && Object.keys(log.metadata).length > 0 && (
                                <div>
                                  <h4 className="font-medium mb-2">Métadonnées</h4>
                                  <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                                    {JSON.stringify(log.metadata, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date/Heure</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Sévérité</TableHead>
                    <TableHead>Titre</TableHead>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAlerts.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell>
                        {new Date(alert.created_at).toLocaleString('fr-FR')}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{alert.alert_type}</Badge>
                      </TableCell>
                      <TableCell>{getSeverityBadge(alert.severity)}</TableCell>
                      <TableCell className="font-medium">{alert.title}</TableCell>
                      <TableCell>
                        {alert.username ? `@${alert.username}` : 'Système'}
                      </TableCell>
                      <TableCell>
                        {alert.is_resolved ? (
                          <Badge variant="default">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Résolue
                          </Badge>
                        ) : (
                          <Badge variant="destructive">En cours</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedAlert(alert)}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                Voir
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>{alert.title}</DialogTitle>
                                <DialogDescription>
                                  Alerte {alert.alert_type} - {alert.severity}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="p-4 bg-muted rounded">
                                  <p>{alert.description}</p>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div><span className="font-medium">Créée le:</span> {new Date(alert.created_at).toLocaleString('fr-FR')}</div>
                                  <div><span className="font-medium">Sévérité:</span> {getSeverityBadge(alert.severity)}</div>
                                  <div><span className="font-medium">IP:</span> {alert.ip_address || 'N/A'}</div>
                                  <div><span className="font-medium">Utilisateur:</span> {alert.username || 'Système'}</div>
                                </div>
                                
                                {alert.metadata && Object.keys(alert.metadata).length > 0 && (
                                  <div>
                                    <h4 className="font-medium mb-2">Détails techniques</h4>
                                    <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                                      {JSON.stringify(alert.metadata, null, 2)}
                                    </pre>
                                  </div>
                                )}

                                {!alert.is_resolved && (
                                  <Button onClick={() => resolveAlert(alert.id)}>
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Marquer comme résolue
                                  </Button>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                          
                          {!alert.is_resolved && (
                            <Button
                              size="sm"
                              onClick={() => resolveAlert(alert.id)}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Résoudre
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backups" className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Démarré le</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Durée</TableHead>
                    <TableHead>Taille</TableHead>
                    <TableHead>Tables</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {systemBackups.map((backup) => (
                    <TableRow key={backup.id}>
                      <TableCell>
                        {new Date(backup.started_at).toLocaleString('fr-FR')}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{backup.backup_type}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(backup.status)}</TableCell>
                      <TableCell>
                        {backup.completed_at ? (
                          `${Math.round((new Date(backup.completed_at).getTime() - new Date(backup.started_at).getTime()) / 1000)}s`
                        ) : backup.status === 'running' ? 'En cours...' : 'N/A'}
                      </TableCell>
                      <TableCell>{formatFileSize(backup.file_size)}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {backup.tables_included.length} tables
                          <div className="text-xs text-muted-foreground">
                            {backup.tables_included.slice(0, 3).join(', ')}
                            {backup.tables_included.length > 3 && '...'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          <Eye className="h-3 w-3 mr-1" />
                          Détails
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};