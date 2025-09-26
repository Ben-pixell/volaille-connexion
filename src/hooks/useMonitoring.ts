import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AuditLog {
  id: string;
  user_id: string | null;
  action_type: string;
  table_name: string | null;
  record_id: string | null;
  old_values: any;
  new_values: any;
  ip_address: string | null;
  user_agent: string | null;
  session_id: string | null;
  created_at: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  metadata: any;
  username?: string;
  full_name?: string;
}

interface SecurityAlert {
  id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  user_id: string | null;
  ip_address: string | null;
  metadata: any;
  is_resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
  username?: string;
  full_name?: string;
}

interface SystemBackup {
  id: string;
  backup_type: 'full' | 'incremental' | 'critical_tables';
  status: 'pending' | 'running' | 'completed' | 'failed';
  file_path: string | null;
  file_size: number | null;
  tables_included: string[];
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  metadata: any;
}

interface MonitoringStats {
  totalLogs: number;
  criticalAlerts: number;
  unresolvedAlerts: number;
  successfulBackups: number;
  failedBackups: number;
  lastBackupDate: string | null;
}

export const useMonitoring = () => {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlert[]>([]);
  const [systemBackups, setSystemBackups] = useState<SystemBackup[]>([]);
  const [stats, setStats] = useState<MonitoringStats | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchAuditLogs = async (limit = 50) => {
    try {
      // Récupérer les logs d'audit
      const { data: logsData, error: logsError } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (logsError) throw logsError;

      // Récupérer les profils pour les utilisateurs
      const userIds = [...new Set(logsData?.map(log => log.user_id).filter(Boolean) || [])];
      let profilesData: any[] = [];
      
      if (userIds.length > 0) {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_id, username, full_name')
          .in('user_id', userIds);
          
        if (!error) {
          profilesData = data || [];
        }
      }

      const logs: AuditLog[] = (logsData || []).map(log => ({
        ...log,
        severity: log.severity as 'info' | 'warning' | 'error' | 'critical',
        ip_address: log.ip_address as string | null,
        username: profilesData.find(p => p.user_id === log.user_id)?.username,
        full_name: profilesData.find(p => p.user_id === log.user_id)?.full_name
      }));

      setAuditLogs(logs);
    } catch (error: any) {
      console.error('Error fetching audit logs:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les logs d\'audit',
        variant: 'destructive'
      });
    }
  };

  const fetchSecurityAlerts = async (limit = 50) => {
    try {
      // Récupérer les alertes de sécurité
      const { data: alertsData, error: alertsError } = await supabase
        .from('security_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (alertsError) throw alertsError;

      // Récupérer les profils pour les utilisateurs
      const userIds = [...new Set(alertsData?.map(alert => alert.user_id).filter(Boolean) || [])];
      let profilesData: any[] = [];
      
      if (userIds.length > 0) {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_id, username, full_name')
          .in('user_id', userIds);
          
        if (!error) {
          profilesData = data || [];
        }
      }

      const alerts: SecurityAlert[] = (alertsData || []).map(alert => ({
        ...alert,
        severity: alert.severity as 'low' | 'medium' | 'high' | 'critical',
        ip_address: alert.ip_address as string | null,
        username: profilesData.find(p => p.user_id === alert.user_id)?.username,
        full_name: profilesData.find(p => p.user_id === alert.user_id)?.full_name
      }));

      setSecurityAlerts(alerts);
    } catch (error: any) {
      console.error('Error fetching security alerts:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les alertes de sécurité',
        variant: 'destructive'
      });
    }
  };

  const fetchSystemBackups = async (limit = 20) => {
    try {
      const { data, error } = await supabase
        .from('system_backups')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      setSystemBackups((data || []).map(backup => ({
        ...backup,
        backup_type: backup.backup_type as 'full' | 'incremental' | 'critical_tables',
        status: backup.status as 'pending' | 'running' | 'completed' | 'failed'
      })));
    } catch (error: any) {
      console.error('Error fetching system backups:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les backups système',
        variant: 'destructive'
      });
    }
  };

  const fetchStats = async () => {
    try {
      // Récupérer les statistiques avec des requêtes parallèles
      const [logsCount, alertsStats, backupsStats] = await Promise.all([
        supabase
          .from('audit_logs')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('security_alerts')
          .select('severity, is_resolved', { count: 'exact' }),
        supabase
          .from('system_backups')
          .select('status, completed_at')
          .order('completed_at', { ascending: false })
      ]);

      const totalLogs = logsCount.count || 0;
      
      const alerts = alertsStats.data || [];
      const criticalAlerts = alerts.filter(a => a.severity === 'critical').length;
      const unresolvedAlerts = alerts.filter(a => !a.is_resolved).length;

      const backups = backupsStats.data || [];
      const successfulBackups = backups.filter(b => b.status === 'completed').length;
      const failedBackups = backups.filter(b => b.status === 'failed').length;
      const lastBackup = backups.find(b => b.completed_at && b.status === 'completed');

      const monitoringStats: MonitoringStats = {
        totalLogs,
        criticalAlerts,
        unresolvedAlerts,
        successfulBackups,
        failedBackups,
        lastBackupDate: lastBackup?.completed_at || null
      };

      setStats(monitoringStats);
    } catch (error: any) {
      console.error('Error fetching monitoring stats:', error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('security_alerts')
        .update({
          is_resolved: true,
          resolved_at: new Date().toISOString(),
          resolved_by: (await supabase.auth.getUser()).data.user?.id
        })
        .eq('id', alertId);

      if (error) throw error;

      toast({
        title: 'Alerte résolue',
        description: 'L\'alerte de sécurité a été marquée comme résolue'
      });

      // Rafraîchir les données
      await Promise.all([fetchSecurityAlerts(), fetchStats()]);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de résoudre l\'alerte',
        variant: 'destructive'
      });
    }
  };

  const triggerBackup = async (backupType: 'full' | 'incremental' | 'critical_tables' = 'critical_tables') => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('automated-backup', {
        body: { backupType }
      });

      if (error) throw error;

      toast({
        title: 'Backup démarré',
        description: `Le backup ${backupType} a été démarré avec succès`
      });

      // Rafraîchir les backups après un délai
      setTimeout(() => {
        fetchSystemBackups();
        fetchStats();
      }, 2000);

    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de démarrer le backup: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const cleanupOldLogs = async () => {
    try {
      const { data, error } = await supabase.rpc('cleanup_old_logs');

      if (error) throw error;

      toast({
        title: 'Nettoyage terminé',
        description: `${data} anciens logs ont été supprimés`
      });

      await Promise.all([fetchAuditLogs(), fetchStats()]);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de nettoyer les anciens logs',
        variant: 'destructive'
      });
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchAuditLogs(),
        fetchSecurityAlerts(),
        fetchSystemBackups(),
        fetchStats()
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  return {
    auditLogs,
    securityAlerts,
    systemBackups,
    stats,
    loading,
    resolveAlert,
    triggerBackup,
    cleanupOldLogs,
    refetch: loadAllData,
    fetchAuditLogs,
    fetchSecurityAlerts,
    fetchSystemBackups
  };
};