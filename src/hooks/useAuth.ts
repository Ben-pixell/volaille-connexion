import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
        
        // Rediriger vers la page d'accueil après déconnexion
        if (event === 'SIGNED_OUT') {
          // Utiliser setTimeout pour éviter les conflits de state
          setTimeout(() => {
            navigate('/home');
          }, 100);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const signUp = async (email: string, password: string, userData: {
    username: string;
    full_name: string;
    city: string;
  }) => {
    try {
      setLoading(true);
      // Synchroniser le nom d'utilisateur avec le nom complet
      const syncedUserData = {
        ...userData,
        username: userData.full_name
      };
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: syncedUserData
        }
      });

      if (error) throw error;

      toast({
        title: "Inscription réussie",
        description: "Vérifiez votre email pour confirmer votre compte."
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur d'inscription",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      toast({
        title: "Connexion réussie",
        description: "Bienvenue sur Easy-Volaille !"
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur de connexion",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);

      // 1) Vérifier la session actuelle
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) console.log('Session error:', sessionError);

      // 2) Si pas de session côté serveur, on fait une déconnexion locale immédiate
      if (!session) {
        await supabase.auth.signOut({ scope: 'local' });
        setSession(null);
        setUser(null);
        toast({ title: 'Déconnexion réussie', description: 'À bientôt !' });
        // La redirection sera gérée par onAuthStateChange
        return;
      }

      // 3) Déconnexion globale (révoque côté serveur) avec repli local si 403/session manquante
      const { error } = await supabase.auth.signOut(); // scope global par défaut
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('session')) {
          // Repli: nettoyer localement si la session serveur est introuvable
          await supabase.auth.signOut({ scope: 'local' });
        } else {
          throw error;
        }
      }

      // L'état et la redirection seront gérés par onAuthStateChange
      toast({ title: 'Déconnexion réussie', description: 'À bientôt !' });
    } catch (error: any) {
      console.error('Signout error:', error);
      // Repli ultime: nettoyage local + redirection
      await supabase.auth.signOut({ scope: 'local' });
      setSession(null);
      setUser(null);
      toast({ title: 'Déconnexion effectuée', description: 'Vous avez été déconnecté.' });
      // La redirection sera gérée par onAuthStateChange
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut
  };
};