import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval_type: string;
  paystack_plan_code: string;
  features: any;
  max_listings: number;
  max_orders: number;
  priority_support: boolean;
  active: boolean;
}

export interface PaymentTransaction {
  id: string;
  reference: string;
  paystack_reference: string;
  amount: number;
  currency: string;
  status: string;
  payment_method: string;
  description: string;
  paid_at: string;
  created_at: string;
}

export const usePaystack = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);

  // Fetch subscription plans
  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('active', true)
        .order('price', { ascending: true });

      if (error) throw error;

      setSubscriptionPlans(data || []);
      return data;
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error('Erreur lors du chargement des plans');
      return [];
    }
  };

  // Fetch user transactions
  const fetchTransactions = async () => {
    if (!user) return [];

    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching transactions:', error);
        toast.error('Erreur lors du chargement des transactions');
        throw error;
      }

      setTransactions(data || []);
      return data;
    } catch (error) {
      console.error('Error fetching transactions:', error);
      return [];
    }
  };

  // Initialize payment for subscription
  const initializeSubscriptionPayment = async (planId: string, organizationId?: string) => {
    if (!user) {
      toast.error('Vous devez être connecté pour souscrire');
      return null;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('paystack-init-payment', {
        body: {
          type: 'subscription',
          planId,
          organizationId
        }
      });

      if (error) throw error;

      if (data.success) {
        // Redirect to Paystack payment page
        window.open(data.data.authorization_url, '_blank');
        return data.data;
      } else {
        throw new Error(data.error || 'Erreur lors de l\'initialisation du paiement');
      }
    } catch (error) {
      console.error('Error initializing payment:', error);
      toast.error('Erreur lors de l\'initialisation du paiement');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Initialize one-time payment
  const initializeOneTimePayment = async (
    amount: number, 
    description: string,
    organizationId?: string
  ) => {
    if (!user) {
      toast.error('Vous devez être connecté pour effectuer un paiement');
      return null;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('paystack-init-payment', {
        body: {
          type: 'one_time',
          amount,
          description,
          organizationId
        }
      });

      if (error) throw error;

      if (data.success) {
        // Redirect to Paystack payment page
        window.open(data.data.authorization_url, '_blank');
        return data.data;
      } else {
        throw new Error(data.error || 'Erreur lors de l\'initialisation du paiement');
      }
    } catch (error) {
      console.error('Error initializing payment:', error);
      toast.error('Erreur lors de l\'initialisation du paiement');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Verify payment status
  const verifyPayment = async (reference: string) => {
    try {
      const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
        headers: {
          'Authorization': `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to verify payment');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error verifying payment:', error);
      return null;
    }
  };

  // Check transaction status locally
  const checkTransactionStatus = async (reference: string) => {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('reference', reference)
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error checking transaction status:', error);
      return null;
    }
  };

  // Validate pending payment manually with audit trail
  const validatePendingPayment = async (transactionReference: string) => {
    try {
      // Log validation attempt
      const { error: auditError1 } = await supabase.rpc('create_audit_log', {
        p_user_id: user?.id,
        p_action_type: 'payment_validation_attempt',
        p_table_name: 'payment_transactions',
        p_record_id: transactionReference,
        p_severity: 'info',
        p_metadata: {
          action: 'admin_validation',
          timestamp: new Date().toISOString()
        }
      });
      if (auditError1) console.error('Audit log error:', auditError1);

      const { data, error } = await supabase.functions.invoke('validate-pending-payment', {
        body: { transactionReference }
      });

      if (error) throw error;

      if (data.success) {
        // Log successful validation
        const { error: auditError2 } = await supabase.rpc('create_audit_log', {
          p_user_id: user?.id,
          p_action_type: 'payment_validated',
          p_table_name: 'payment_transactions',
          p_record_id: transactionReference,
          p_severity: 'info',
          p_metadata: {
            result: 'success',
            transaction_id: data.transaction?.id
          }
        });
        if (auditError2) console.error('Audit log error:', auditError2);

        toast.success('Paiement validé avec succès');
        await fetchTransactions();
        return data.transaction;
      } else {
        // Log failed validation
        const { error: auditError3 } = await supabase.rpc('create_audit_log', {
          p_user_id: user?.id,
          p_action_type: 'payment_validation_failed',
          p_table_name: 'payment_transactions',
          p_record_id: transactionReference,
          p_severity: 'warning',
          p_metadata: {
            result: 'failure',
            paystack_status: data.paystackStatus,
            error: data.error
          }
        });
        if (auditError3) console.error('Audit log error:', auditError3);

        const paystackStatus = data.paystackStatus;
        let errorMessage = data.error || 'Erreur lors de la validation';
        
        if (paystackStatus) {
          const statusMessages: Record<string, string> = {
            'abandoned': 'Transaction abandonnée (paiement non complété)',
            'failed': 'Paiement échoué',
            'reversed': 'Paiement annulé',
            'pending': 'Paiement en cours de traitement'
          };
          
          const statusLabel = statusMessages[paystackStatus] || `Statut: ${paystackStatus}`;
          errorMessage = `${errorMessage} - ${statusLabel}`;
        }
        
        toast.error(errorMessage, {
          duration: 5000
        });
        return null;
      }
    } catch (error: any) {
      console.error('Error validating payment:', error);
      const errorMessage = error?.message || 'Erreur lors de la validation du paiement';
      toast.error(errorMessage);
      return null;
    }
  };

  return {
    loading,
    subscriptionPlans,
    transactions,
    fetchPlans,
    fetchTransactions,
    initializeSubscriptionPayment,
    initializeOneTimePayment,
    verifyPayment,
    checkTransactionStatus,
    validatePendingPayment
  };
};