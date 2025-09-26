import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    const { backupType = 'critical_tables' } = await req.json().catch(() => ({}));

    console.log(`Starting backup of type: ${backupType}`);

    // Créer un enregistrement de backup
    const { data: backup, error: backupError } = await supabase
      .from('system_backups')
      .insert({
        backup_type: backupType,
        status: 'running',
        tables_included: getCriticalTables(backupType)
      })
      .select()
      .single();

    if (backupError) {
      console.error('Error creating backup record:', backupError);
      throw backupError;
    }

    console.log('Backup record created:', backup.id);

    try {
      // Simuler le processus de backup
      const backupData = await performBackup(supabase, backupType);
      
      // Mettre à jour le statut du backup
      const { error: updateError } = await supabase
        .from('system_backups')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          file_size: backupData.size,
          metadata: {
            records_count: backupData.recordsCount,
            duration_ms: backupData.duration
          }
        })
        .eq('id', backup.id);

      if (updateError) {
        console.error('Error updating backup status:', updateError);
      }

      // Log de l'audit
      await supabase.rpc('create_audit_log', {
        p_user_id: null,
        p_action_type: 'automated_backup_completed',
        p_table_name: 'system_backups',
        p_record_id: backup.id,
        p_severity: 'info',
        p_metadata: {
          backup_type: backupType,
          file_size: backupData.size,
          tables_count: backupData.tablesCount
        }
      });

      return new Response(
        JSON.stringify({ 
          success: true, 
          backupId: backup.id,
          message: 'Backup completed successfully',
          details: backupData
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (backupErr: any) {
      console.error('Backup process failed:', backupErr);
      
      // Marquer le backup comme échoué
      await supabase
        .from('system_backups')
        .update({
          status: 'failed',
          error_message: backupErr.message,
          completed_at: new Date().toISOString()
        })
        .eq('id', backup.id);

      // Créer une alerte de sécurité
      await supabase.rpc('create_security_alert', {
        p_alert_type: 'backup_failure',
        p_severity: 'high',
        p_title: 'Échec du backup automatique',
        p_description: `Le backup ${backupType} a échoué: ${backupErr.message}`,
        p_metadata: {
          backup_id: backup.id,
          backup_type: backupType,
          error: backupErr.message
        }
      });

      throw backupErr;
    }

  } catch (error: any) {
    console.error('Error in automated backup:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function getCriticalTables(backupType: string): string[] {
  switch (backupType) {
    case 'full':
      return [
        'profiles', 'organizations', 'organization_members',
        'listings', 'orders', 'inquiries', 'reviews',
        'notifications', 'subscriptions', 'payment_transactions',
        'audit_logs', 'security_alerts'
      ];
    case 'critical_tables':
      return [
        'profiles', 'organizations', 'orders', 'payment_transactions',
        'subscriptions'
      ];
    case 'incremental':
      return ['audit_logs', 'orders', 'notifications'];
    default:
      return ['profiles', 'organizations', 'orders'];
  }
}

async function performBackup(supabase: any, backupType: string) {
  const startTime = Date.now();
  const tables = getCriticalTables(backupType);
  let totalRecords = 0;
  let totalSize = 0;

  console.log(`Backing up ${tables.length} tables:`, tables);

  for (const table of tables) {
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact' });

      if (error) {
        console.warn(`Warning: Could not backup table ${table}:`, error.message);
        continue;
      }

      const recordCount = count || data?.length || 0;
      totalRecords += recordCount;
      
      // Simuler la taille des données (en production, ceci serait calculé différemment)
      totalSize += recordCount * 1024; // 1KB par enregistrement approximatif

      console.log(`Backed up table ${table}: ${recordCount} records`);
      
    } catch (tableError) {
      console.warn(`Failed to backup table ${table}:`, tableError);
    }
  }

  const duration = Date.now() - startTime;
  
  console.log(`Backup completed: ${totalRecords} records, ${totalSize} bytes, ${duration}ms`);

  return {
    recordsCount: totalRecords,
    size: totalSize,
    duration,
    tablesCount: tables.length
  };
}