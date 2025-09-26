import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

interface AutomationSettings {
  id: string;
  feature_name: string;
  is_enabled: boolean;
  schedule: string;
  last_run: string | null;
  next_run: string | null;
  settings: {
    days_after_delivery: number;
    send_notifications: boolean;
    send_emails: boolean;
    max_reminders_per_order: number;
  };
}

export const useAutomation = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadAutomationSettings = useCallback(async (featureName: string): Promise<AutomationSettings | null> => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('automation_settings')
        .select('*')
        .eq('feature_name', featureName)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        // Parse the settings JSON properly
        const parsedSettings = typeof data.settings === 'string' 
          ? JSON.parse(data.settings) 
          : data.settings;

        return {
          ...data,
          settings: parsedSettings as AutomationSettings['settings']
        };
      }

      return null;
    } catch (error: any) {
      console.error('Error loading automation settings:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les paramètres d'automatisation",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const updateAutomationSettings = useCallback(async (
    id: string, 
    updates: Partial<Omit<AutomationSettings, 'id'>>
  ): Promise<boolean> => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('automation_settings')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Paramètres mis à jour",
        description: "Les paramètres d'automatisation ont été sauvegardés",
      });
      
      return true;
    } catch (error: any) {
      console.error('Error updating settings:', error);
      toast({
        title: "Erreur de mise à jour",
        description: error.message,
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const testAutomation = useCallback(async (functionName: string, testData = {}) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: { test: true, ...testData }
      });

      if (error) throw error;

      toast({
        title: "Test terminé avec succès",
        description: `Fonction ${functionName} exécutée`,
      });

      return data;
    } catch (error: any) {
      console.error('Error testing automation:', error);
      toast({
        title: "Erreur lors du test",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const getAutomationStatus = useCallback(async (featureName: string) => {
    try {
      const { data, error } = await supabase
        .from('automation_settings')
        .select('is_enabled, last_run, next_run')
        .eq('feature_name', featureName)
        .single();

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Error getting automation status:', error);
      return null;
    }
  }, []);

  return {
    loading,
    loadAutomationSettings,
    updateAutomationSettings,
    testAutomation,
    getAutomationStatus,
  };
};