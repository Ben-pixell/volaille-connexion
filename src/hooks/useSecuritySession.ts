import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

interface SessionInfo {
  loginTime: Date;
  lastActivity: Date;
  ipAddress?: string;
  userAgent?: string;
  sessionId: string;
}

interface SuspiciousActivity {
  type: 'unusual_location' | 'multiple_devices' | 'failed_attempts';
  timestamp: Date;
  details: string;
}

export const useSecuritySession = () => {
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [suspiciousActivities, setSuspiciousActivities] = useState<SuspiciousActivity[]>([]);
  const [sessionExpiry, setSessionExpiry] = useState<Date | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  // Durée de session maximale (24 heures)
  const MAX_SESSION_DURATION = 24 * 60 * 60 * 1000;

  const initializeSession = useCallback(() => {
    if (!user) return;

    const now = new Date();
    const sessionData: SessionInfo = {
      loginTime: now,
      lastActivity: now,
      sessionId: user.id + '_' + now.getTime(),
      ipAddress: '', // Serait récupéré côté serveur
      userAgent: navigator.userAgent
    };

    setSessionInfo(sessionData);
    setSessionExpiry(new Date(now.getTime() + MAX_SESSION_DURATION));

    // Stocker les informations de session
    localStorage.setItem('session_info', JSON.stringify(sessionData));
    localStorage.setItem('session_expiry', sessionExpiry?.toISOString() || '');
  }, [user, sessionExpiry]);

  const updateLastActivity = useCallback(() => {
    if (!sessionInfo) return;

    const now = new Date();
    const updatedSession = {
      ...sessionInfo,
      lastActivity: now
    };

    setSessionInfo(updatedSession);
    localStorage.setItem('session_info', JSON.stringify(updatedSession));
  }, [sessionInfo]);

  const checkSessionExpiry = useCallback(async () => {
    if (!sessionExpiry || !user) return;

    const now = new Date();
    if (now >= sessionExpiry) {
      toast({
        title: "Session expirée",
        description: "Votre session a expiré pour des raisons de sécurité. Veuillez vous reconnecter.",
        variant: "destructive"
      });

      // Déconnecter l'utilisateur
      await supabase.auth.signOut();
      localStorage.removeItem('session_info');
      localStorage.removeItem('session_expiry');
    }
  }, [sessionExpiry, user, toast]);

  const detectSuspiciousActivity = useCallback(() => {
    if (!sessionInfo) return;

    // Simuler la détection d'activité suspecte
    // En production, ceci serait fait côté serveur
    const activities: SuspiciousActivity[] = [];

    // Vérifier les connexions multiples
    const storedSessions = localStorage.getItem('all_sessions');
    if (storedSessions) {
      const sessions = JSON.parse(storedSessions);
      if (sessions.length > 3) {
        activities.push({
          type: 'multiple_devices',
          timestamp: new Date(),
          details: 'Connexions simultanées détectées sur plusieurs appareils'
        });
      }
    }

    // Vérifier l'agent utilisateur inhabituel
    const lastUserAgent = localStorage.getItem('last_user_agent');
    if (lastUserAgent && lastUserAgent !== navigator.userAgent) {
      activities.push({
        type: 'unusual_location',
        timestamp: new Date(),
        details: 'Connexion depuis un nouvel appareil ou navigateur'
      });
    }

    if (activities.length > 0) {
      setSuspiciousActivities(prev => [...prev, ...activities]);
      
      // Notifier l'utilisateur
      toast({
        title: "Activité suspecte détectée",
        description: "Nous avons détecté une activité inhabituelle sur votre compte",
        variant: "destructive"
      });
    }

    localStorage.setItem('last_user_agent', navigator.userAgent);
  }, [sessionInfo, toast]);

  const forceLogoutAllDevices = async () => {
    try {
      // Révoquer tous les tokens de refresh
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;

      toast({
        title: "Déconnexion réussie",
        description: "Vous avez été déconnecté de tous vos appareils"
      });

      // Nettoyer le stockage local
      localStorage.removeItem('session_info');
      localStorage.removeItem('session_expiry');
      localStorage.removeItem('all_sessions');
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible de déconnecter tous les appareils",
        variant: "destructive"
      });
    }
  };

  // Surveiller l'activité de l'utilisateur
  useEffect(() => {
    if (!user) return;

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const activityHandler = () => updateLastActivity();

    events.forEach(event => {
      document.addEventListener(event, activityHandler, { passive: true });
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, activityHandler);
      });
    };
  }, [user, updateLastActivity]);

  // Vérifier périodiquement l'expiration de session
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      checkSessionExpiry();
      detectSuspiciousActivity();
    }, 60000); // Vérifier chaque minute

    return () => clearInterval(interval);
  }, [user, checkSessionExpiry, detectSuspiciousActivity]);

  // Initialiser la session au login
  useEffect(() => {
    if (user && !sessionInfo) {
      initializeSession();
    } else if (!user) {
      setSessionInfo(null);
      setSessionExpiry(null);
      setSuspiciousActivities([]);
    }
  }, [user, sessionInfo, initializeSession]);

  return {
    sessionInfo,
    sessionExpiry,
    suspiciousActivities,
    forceLogoutAllDevices,
    updateLastActivity
  };
};