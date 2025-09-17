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
            navigate('/');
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
      
      // Vérifier d'abord si on a une session active
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.log('Session error:', sessionError);
      }
      
      // Si pas de session, nettoyage local et redirection
      if (!session) {
        setSession(null);
        setUser(null);
        toast({
          title: "Déconnexion réussie",
          description: "À bientôt !"
        });
        navigate('/');
        return;
      }
      
      // Tentative de déconnexion côté serveur
      const { error } = await supabase.auth.signOut();
      
      // Ignorer les erreurs de session manquante car l'utilisateur est déjà déconnecté
      if (error && !error.message.toLowerCase().includes('session')) {
        throw error;
      }
      
      // L'état sera nettoyé par onAuthStateChange ou manuellement si besoin
      toast({
        title: "Déconnexion réussie",
        description: "À bientôt !"
      });
      
    } catch (error: any) {
      console.error('Signout error:', error);
      
      // Même en cas d'erreur, on nettoie localement
      setSession(null);
      setUser(null);
      
      toast({
        title: "Déconnexion effectuée",
        description: "Vous avez été déconnecté."
      });
      
      navigate('/');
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