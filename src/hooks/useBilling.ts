import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Subscription = Tables<'subscriptions'>;

export const useBilling = () => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchSubscription = async () => {
    if (!user) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setSubscription(data);
    } catch (error: any) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const createSubscription = async (plan: 'basic' | 'premium' | 'enterprise', organizationId?: string) => {
    if (!user) return { error: 'No user logged in' };

    try {
      // This would integrate with Paystack
      // For now, we'll create a mock subscription
      const { data, error } = await supabase
        .from('subscriptions')
        .insert({
          user_id: user.id,
          organization_id: organizationId,
          plan,
          status: 'pending',
          current_period_start: new Date().toISOString(),
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Abonnement créé",
        description: "Votre abonnement a été créé"
      });

      fetchSubscription();
      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const cancelSubscription = async () => {
    if (!subscription) return { error: 'No subscription found' };

    try {
      const { error } = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled' })
        .eq('id', subscription.id);

      if (error) throw error;

      toast({
        title: "Abonnement annulé",
        description: "Votre abonnement a été annulé"
      });

      fetchSubscription();
      return { error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { error };
    }
  };

  const hasActiveSubscription = () => {
    return subscription && subscription.status === 'active';
  };

  const canCreateListings = () => {
    // Basic logic - could be expanded based on plan limits
    return hasActiveSubscription() || subscription?.plan === 'basic';
  };

  useEffect(() => {
    fetchSubscription();
  }, [user]);

  return {
    subscription,
    loading,
    hasActiveSubscription,
    canCreateListings,
    fetchSubscription,
    createSubscription,
    cancelSubscription
  };
};