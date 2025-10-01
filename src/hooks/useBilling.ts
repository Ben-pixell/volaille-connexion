import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Subscription = Tables<'subscriptions'>;
type SubscriptionPlan = Tables<'subscription_plans'>;

export const useBilling = () => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [currentPlan, setCurrentPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchSubscription = async () => {
    if (!user) {
      setSubscription(null);
      setCurrentPlan(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: subscriptionData, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (error) {
        throw error;
      }

      setSubscription(subscriptionData);

      // Fetch current plan details if subscription exists
      if (subscriptionData?.plan) {
        const { data: planData, error: planError } = await supabase
          .from('subscription_plans')
          .select('*')
          .eq('name', subscriptionData.plan)
          .eq('active', true)
          .maybeSingle();

        if (planError) {
          console.error('Error fetching plan:', planError);
        } else {
          setCurrentPlan(planData);
        }
      } else {
        setCurrentPlan(null);
      }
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

  const hasActiveSubscription = useCallback(() => {
    return subscription && subscription.status === 'active' && !isTrialExpired();
  }, [subscription]);

  const isTrialExpired = useCallback(() => {
    if (!subscription || subscription.plan !== 'trial_breeder') return false;
    if (!subscription.current_period_end) return false;
    
    const endDate = new Date(subscription.current_period_end);
    return new Date() > endDate;
  }, [subscription]);

  const isWithinGracePeriod = useCallback(() => {
    if (!isTrialExpired()) return false;
    if (!subscription || !subscription.current_period_end) return false;
    
    const endDate = new Date(subscription.current_period_end);
    const gracePeriod = 7 * 24 * 60 * 60 * 1000; // 7 jours
    const graceEndDate = new Date(endDate.getTime() + gracePeriod);
    
    return new Date() <= graceEndDate;
  }, [subscription, isTrialExpired]);

  const getGraceDaysRemaining = useCallback(() => {
    if (!isWithinGracePeriod()) return 0;
    if (!subscription || !subscription.current_period_end) return 0;
    
    const endDate = new Date(subscription.current_period_end);
    const gracePeriod = 7 * 24 * 60 * 60 * 1000; // 7 jours
    const graceEndDate = new Date(endDate.getTime() + gracePeriod);
    const now = new Date();
    const diffTime = graceEndDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  }, [subscription, isWithinGracePeriod]);

  const getTrialDaysRemaining = useCallback(() => {
    if (!subscription || subscription.plan !== 'trial_breeder' || !subscription.current_period_end) {
      return null;
    }
    
    const endDate = new Date(subscription.current_period_end);
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  }, [subscription]);

  const isOnTrialPlan = useCallback(() => {
    return subscription?.plan === 'trial_breeder';
  }, [subscription]);

  // Check if user can have trial plan
  const canHaveTrialPlan = useCallback(async () => {
    if (!user) return false;
    
    try {
      const { data, error } = await supabase.rpc('can_have_trial_plan', {
        p_user_id: user.id
      });
      
      if (error) throw error;
      return data as boolean;
    } catch (error) {
      console.error('Error checking trial plan eligibility:', error);
      return false;
    }
  }, [user]);

  // Format plan name for display
  const formatPlanName = useCallback((planName?: string) => {
    if (!planName) return 'Aucun plan';
    
    const planNameMap: { [key: string]: string } = {
      'trial_breeder': 'Période d\'essai (3 mois)',
      'basic': 'Basic',
      'standard': 'Standard', 
      'premium': 'Premium',
      'enterprise': 'Enterprise'
    };
    
    return planNameMap[planName] || planName;
  }, []);

  // Check if user can create more listings
  const canCreateListings = useCallback(async () => {
    if (!user) return { canCreate: false, reason: 'Utilisateur non connecté' };
    
    // Check if trial has expired but within grace period
    if (isTrialExpired() && !isWithinGracePeriod()) {
      return { 
        canCreate: false, 
        reason: 'Votre période d\'essai de 3 mois a expiré. Veuillez souscrire à un plan payant pour continuer à créer des annonces.',
        isTrialExpired: true,
        suggestedActions: [
          "Souscrire à un plan payant",
          "Contacter le support pour une extension"
        ]
      };
    }

    // Grace period - limited functionality
    if (isTrialExpired() && isWithinGracePeriod()) {
      const graceDays = getGraceDaysRemaining();
      return {
        canCreate: true,
        isGracePeriod: true,
        graceDaysRemaining: graceDays,
        reason: `Période de grâce : ${graceDays} jour(s) restant(s). Fonctionnalités limitées.`,
        suggestedActions: [
          "Souscrire rapidement à un plan payant",
          "Sauvegarder vos données importantes"
        ]
      };
    }
    
    // If no active subscription, deny creation
    if (!hasActiveSubscription() || !currentPlan) {
      return { 
        canCreate: false, 
        reason: 'Aucun abonnement actif',
        suggestedActions: [
          "Souscrire à un plan adapté à vos besoins",
          "Démarrer un essai gratuit"
        ]
      };
    }

    // Check current listing count vs plan limit
    try {
      const { count, error } = await supabase
        .from('listings')
        .select('*', { count: 'exact', head: true })
        .eq('created_by', user.id)
        .eq('availability', true);

      if (error) throw error;

      const currentCount = count || 0;
      const maxListings = currentPlan.max_listings || 0;

      // -1 means unlimited
      if (maxListings === -1) {
        return { canCreate: true, currentCount, isUnlimited: true };
      }

      // At limit - suggest actions
      if (currentCount >= maxListings) {
        return { 
          canCreate: false, 
          reason: `Limite atteinte (${currentCount}/${maxListings} annonces)`,
          currentCount,
          maxAllowed: maxListings,
          isAtLimit: true,
          suggestedActions: [
            "Passer au plan supérieur",
            "Optimiser vos annonces existantes"
          ]
        };
      }

      // Warning at 80% capacity
      const warningThreshold = Math.floor(maxListings * 0.8);
      const isNearLimit = currentCount >= warningThreshold;

      return { 
        canCreate: true, 
        currentCount, 
        maxAllowed: maxListings,
        isNearLimit,
        warningMessage: isNearLimit 
          ? `Attention : ${currentCount}/${maxListings} annonces utilisées (${Math.round((currentCount/maxListings) * 100)}%)`
          : undefined,
        suggestedActions: isNearLimit ? [
          "Considérer une mise à niveau vers un plan supérieur",
          "Optimiser vos annonces actuelles"
        ] : undefined
      };
    } catch (error) {
      console.error('Error checking listing limits:', error);
      return { canCreate: false, reason: 'Erreur lors de la vérification' };
    }
  }, [user, subscription, currentPlan, hasActiveSubscription, isTrialExpired, isWithinGracePeriod, getGraceDaysRemaining]);

  // Check if user can create more orders 
  const canCreateOrders = useCallback(async () => {
    if (!user) return { canCreate: false, reason: 'Utilisateur non connecté' };
    
    // Check if trial has expired but within grace period
    if (isTrialExpired() && !isWithinGracePeriod()) {
      return { 
        canCreate: false, 
        reason: 'Votre période d\'essai de 3 mois a expiré. Veuillez souscrire à un plan payant pour continuer.',
        isTrialExpired: true,
        suggestedActions: [
          "Souscrire à un plan payant",
          "Contacter le support"
        ]
      };
    }

    // Grace period - limited functionality
    if (isTrialExpired() && isWithinGracePeriod()) {
      const graceDays = getGraceDaysRemaining();
      return {
        canCreate: true,
        isGracePeriod: true,
        graceDaysRemaining: graceDays,
        reason: `Période de grâce : ${graceDays} jour(s) restant(s). Fonctionnalités limitées.`,
        suggestedActions: ["Souscrire rapidement à un plan payant"]
      };
    }
    
    // If no active subscription, allow basic usage with limitations
    if (!hasActiveSubscription() || !currentPlan) {
      return { 
        canCreate: true, 
        isLimitedMode: true,
        reason: 'Mode limité : 5 commandes par mois maximum sans abonnement',
        suggestedActions: ["Souscrire pour des commandes illimitées"]
      };
    }

    try {
      const { count, error } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('buyer_id', user.id)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()); // Last 30 days

      if (error) throw error;

      const currentCount = count || 0;
      const maxOrders = currentPlan.max_orders || 0;

      // -1 means unlimited
      if (maxOrders === -1) {
        return { canCreate: true, currentCount, isUnlimited: true };
      }

      // At limit
      if (currentCount >= maxOrders) {
        return { 
          canCreate: false, 
          reason: `Limite mensuelle atteinte (${currentCount}/${maxOrders} commandes)`,
          currentCount,
          maxAllowed: maxOrders,
          isAtLimit: true,
          suggestedActions: [
            "Attendre le renouvellement mensuel",
            "Passer au plan supérieur",
            "Optimiser vos commandes existantes"
          ]
        };
      }

      // Warning at 80% capacity
      const warningThreshold = Math.floor(maxOrders * 0.8);
      const isNearLimit = currentCount >= warningThreshold;

      return { 
        canCreate: true, 
        currentCount, 
        maxAllowed: maxOrders,
        isNearLimit,
        warningMessage: isNearLimit 
          ? `Attention : ${currentCount}/${maxOrders} commandes utilisées ce mois (${Math.round((currentCount/maxOrders) * 100)}%)`
          : undefined,
        suggestedActions: isNearLimit ? [
          "Considérer une mise à niveau vers un plan supérieur"
        ] : undefined
      };
    } catch (error) {
      console.error('Error checking order limits:', error);
      return { canCreate: false, reason: 'Erreur lors de la vérification' };
    }
  }, [user, subscription, currentPlan, hasActiveSubscription, isTrialExpired, isWithinGracePeriod, getGraceDaysRemaining]);

  // Get plan limits for display
  const getPlanLimits = () => {
    if (!currentPlan) return null;
    
    return {
      maxListings: currentPlan.max_listings,
      maxOrders: currentPlan.max_orders,
      planName: currentPlan.name,
      hasUnlimitedListings: currentPlan.max_listings === -1,
      hasUnlimitedOrders: currentPlan.max_orders === -1
    };
  };

  useEffect(() => {
    fetchSubscription();
  }, [user]);

  return {
    subscription,
    currentPlan,
    loading,
    hasActiveSubscription,
    canCreateListings,
    canCreateOrders,
    getPlanLimits,
    fetchSubscription,
    createSubscription,
    cancelSubscription,
    isTrialExpired,
    getTrialDaysRemaining,
    isOnTrialPlan,
    formatPlanName,
    isWithinGracePeriod,
    getGraceDaysRemaining,
    canHaveTrialPlan
  };
};