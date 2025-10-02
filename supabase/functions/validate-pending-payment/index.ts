import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transactionReference } = await req.json();

    if (!transactionReference) {
      return new Response(
        JSON.stringify({ success: false, error: 'Référence de transaction requise' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // Get admin user ID for audit trail
    const authHeader = req.headers.get('Authorization');
    let adminUserId = null;
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      adminUserId = user?.id;
    }

    // Rate limiting check
    const identifier = adminUserId || 'anonymous';
    const { data: rateLimitData, error: rateLimitError } = await supabase.rpc('check_rate_limit', {
      p_identifier: identifier,
      p_endpoint: 'validate-pending-payment',
      p_max_requests: 30, // 30 validations max par admin
      p_window_minutes: 15
    });

    if (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
    } else if (rateLimitData && !rateLimitData.allowed) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Limite de requêtes atteinte. Réessayez dans ${Math.ceil(rateLimitData.retry_after / 60)} minutes.` 
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier le statut du paiement auprès de Paystack
    const paystackResponse = await fetch(`https://api.paystack.co/transaction/verify/${transactionReference}`, {
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!paystackResponse.ok) {
      throw new Error('Erreur lors de la vérification Paystack');
    }

    const paystackData = await paystackResponse.json();
    console.log('Paystack verification result:', paystackData);

    if (paystackData.status && paystackData.data.status === 'success') {
      // Le paiement est confirmé sur Paystack, mettre à jour notre DB
      const { data: transaction, error: transactionError } = await supabase
        .from('payment_transactions')
        .update({
          status: 'paid',
          paystack_reference: paystackData.data.reference,
          payment_method: paystackData.data.authorization?.channel || 'unknown',
          paid_at: new Date().toISOString()
        })
        .eq('reference', transactionReference)
        .select()
        .single();

      if (transactionError) {
        console.error('Error updating transaction:', transactionError);
        throw new Error('Erreur lors de la mise à jour de la transaction');
      }

      // Si c'est un abonnement, créer/mettre à jour l'abonnement
      if (transaction.metadata && transaction.metadata.type === 'subscription') {
        await createOrUpdateSubscription(supabase, transaction, paystackData.data);
      }

      // Créer une notification de succès
      await supabase.from('notifications').insert({
        user_id: transaction.user_id,
        title: 'Paiement validé',
        message: `Votre paiement de ${transaction.amount} ${transaction.currency} a été validé avec succès.`,
        type: 'payment_success'
      });

      // Audit trail: log admin validation
      if (adminUserId) {
        await supabase.rpc('create_audit_log', {
          p_user_id: adminUserId,
          p_action_type: 'admin_payment_validation',
          p_table_name: 'payment_transactions',
          p_record_id: transactionReference,
          p_severity: 'info',
          p_metadata: {
            validated_user_id: transaction.user_id,
            amount: transaction.amount,
            description: transaction.description,
            paystack_status: paystackData.data?.status
          }
        });
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Paiement validé avec succès',
          transaction 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else {
      // Return 200 with success: false so client can properly read the response body
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Le paiement n\'est pas confirmé sur Paystack',
          paystackStatus: paystackData.data?.status 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error: any) {
    console.error('Error validating payment:', error);
    return new Response(
      JSON.stringify({ success: false, error: error?.message || 'Erreur de validation' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function createOrUpdateSubscription(supabase: any, transaction: any, paystackData: any) {
  const metadata = transaction.metadata;
  
  if (!metadata.plan_id) {
    console.error('Missing plan_id in transaction metadata');
    return;
  }

  // Récupérer les détails du plan
  const { data: plan } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', metadata.plan_id)
    .single();

  if (!plan) {
    console.error('Plan not found:', metadata.plan_id);
    return;
  }

  // Calculer la prochaine date de paiement
  const nextPaymentDate = new Date();
  if (plan.interval_type === 'monthly') {
    nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
  } else if (plan.interval_type === 'yearly') {
    nextPaymentDate.setFullYear(nextPaymentDate.getFullYear() + 1);
  }

  // Créer ou mettre à jour l'abonnement
  await supabase.from('subscriptions').upsert({
    user_id: transaction.user_id,
    organization_id: metadata.organization_id,
    plan: plan.name,
    status: 'active',
    paystack_customer_code: paystackData.customer?.customer_code,
    paystack_authorization_code: paystackData.authorization?.authorization_code,
    paystack_plan_code: plan.paystack_plan_code,
    amount: plan.price,
    currency: plan.currency,
    payment_method: paystackData.authorization?.channel,
    current_period_start: new Date().toISOString(),
    current_period_end: nextPaymentDate.toISOString(),
    last_payment_date: new Date().toISOString(),
    next_payment_date: nextPaymentDate.toISOString()
  }, { 
    onConflict: 'user_id',
    ignoreDuplicates: false 
  });

  console.log('Subscription activated for user:', transaction.user_id);
}