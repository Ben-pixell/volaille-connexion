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

// Rate limiting helper
async function checkRateLimit(supabase: any, identifier: string, endpoint: string): Promise<{ allowed: boolean; message?: string }> {
  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_identifier: identifier,
    p_endpoint: endpoint,
    p_max_requests: 20, // 20 requêtes max
    p_window_minutes: 15 // par fenêtre de 15 minutes
  });

  if (error) {
    console.error('Rate limit check error:', error);
    return { allowed: true }; // En cas d'erreur, on laisse passer
  }

  if (!data.allowed) {
    return {
      allowed: false,
      message: `Limite de requêtes atteinte. Réessayez dans ${Math.ceil(data.retry_after / 60)} minutes.`
    };
  }

  return { allowed: true };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // Get identifier for rate limiting (IP or signature)
    const signature = req.headers.get('x-paystack-signature');
    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
    const identifier = signature?.substring(0, 16) || clientIp;

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, identifier, 'paystack-webhook');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ error: rateLimitResult.message }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!paystackSecretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not configured');
    }

    // Verify webhook signature
    const body = await req.text();
    
    if (!signature) {
      console.error('No signature provided');
      return new Response('No signature', { status: 400 });
    }

    // Verify the signature
    const { crypto } = await import("https://deno.land/std@0.208.0/crypto/mod.ts");
    const encoder = new TextEncoder();
    const keyData = encoder.encode(paystackSecretKey);
    const bodyData = encoder.encode(body);
    
    if (!signature) {
      console.error('No signature provided');
      return new Response('No signature', { status: 400 });
    }

    // Verify the signature
    const encoder = new TextEncoder();
    const keyData = encoder.encode(paystackSecretKey);
    const bodyData = encoder.encode(body);
    
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-512' },
      false,
      ['sign']
    );
    
    const signature_buffer = await crypto.subtle.sign('HMAC', cryptoKey, bodyData);
    const hash = Array.from(new Uint8Array(signature_buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
      
    if (hash !== signature) {
      console.error('Invalid signature');
      return new Response('Invalid signature', { status: 400 });
    }

    console.log('Webhook signature verified');

    const webhookData = JSON.parse(body);
    const { event, data } = webhookData;

    // Create Supabase client with service role
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // Log webhook for debugging
    await supabase.from('paystack_webhooks').insert({
      event_type: event,
      paystack_reference: data.reference,
      data: webhookData,
      processed: false
    });

    console.log('Processing webhook event:', event);

    switch (event) {
      case 'charge.success':
        await handleChargeSuccess(supabase, data);
        break;
        
      case 'subscription.create':
        await handleSubscriptionCreate(supabase, data);
        break;
        
      case 'subscription.disable':
        await handleSubscriptionDisable(supabase, data);
        break;
        
      case 'invoice.create':
      case 'invoice.payment_failed':
        await handleInvoiceEvents(supabase, event, data);
        break;
        
      default:
        console.log('Unhandled webhook event:', event);
    }

    // Mark webhook as processed
    await supabase
      .from('paystack_webhooks')
      .update({ processed: true })
      .eq('paystack_reference', data.reference)
      .eq('event_type', event);

    return new Response('OK', { status: 200, headers: corsHeaders });

  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response('Error', { status: 500, headers: corsHeaders });
  }
});

async function handleChargeSuccess(supabase: any, data: any) {
  console.log('Processing successful charge:', data.reference);

  const { reference, amount, currency, customer, authorization, metadata } = data;

  // Update transaction status
  const { error: transactionError } = await supabase
    .from('payment_transactions')
    .update({
      status: 'paid',
      paystack_reference: reference,
      payment_method: authorization?.channel || 'unknown',
      paid_at: new Date().toISOString()
    })
    .eq('reference', metadata?.custom_fields?.[0]?.value || reference);

  if (transactionError) {
    console.error('Error updating transaction:', transactionError);
    return;
  }

  // If it's a subscription payment, create or update subscription
  if (metadata?.type === 'subscription' && metadata?.plan_id) {
    await handleSubscriptionPayment(supabase, data);
  }

  // Create notification for successful payment
  if (metadata?.user_id) {
    await supabase.from('notifications').insert({
      user_id: metadata.user_id,
      title: 'Paiement confirmé',
      message: `Votre paiement de ${amount / 100} ${currency} a été confirmé avec succès.`,
      type: 'payment_success'
    });
  }

  console.log('Charge success processed successfully');
}

async function handleSubscriptionPayment(supabase: any, data: any) {
  const { customer, authorization, metadata, paid_at } = data;
  
  if (!metadata?.user_id || !metadata?.plan_id) {
    console.error('Missing user_id or plan_id in metadata');
    return;
  }

  // Get plan details
  const { data: plan } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', metadata.plan_id)
    .single();

  if (!plan) {
    console.error('Plan not found:', metadata.plan_id);
    return;
  }

  // Calculate next payment date
  const nextPaymentDate = new Date();
  if (plan.interval_type === 'monthly') {
    nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
  } else if (plan.interval_type === 'yearly') {
    nextPaymentDate.setFullYear(nextPaymentDate.getFullYear() + 1);
  }

  // Create or update subscription
  await supabase.from('subscriptions').upsert({
    user_id: metadata.user_id,
    organization_id: metadata.organization_id,
    plan: plan.name,
    status: 'active',
    paystack_customer_code: customer.customer_code,
    paystack_authorization_code: authorization.authorization_code,
    paystack_plan_code: plan.paystack_plan_code,
    amount: plan.price,
    currency: plan.currency,
    payment_method: authorization.channel,
    current_period_start: new Date().toISOString(),
    current_period_end: nextPaymentDate.toISOString(),
    last_payment_date: paid_at,
    next_payment_date: nextPaymentDate.toISOString()
  }, { 
    onConflict: 'user_id',
    ignoreDuplicates: false 
  });

  console.log('Subscription updated for user:', metadata.user_id);
}

async function handleSubscriptionCreate(supabase: any, data: any) {
  console.log('Processing subscription creation:', data);
  // Handle subscription creation logic here
}

async function handleSubscriptionDisable(supabase: any, data: any) {
  console.log('Processing subscription disable:', data);
  
  const { customer } = data;
  
  // Update subscription status to cancelled
  await supabase
    .from('subscriptions')
    .update({ 
      status: 'cancelled',
      updated_at: new Date().toISOString()
    })
    .eq('paystack_customer_code', customer.customer_code);

  console.log('Subscription disabled for customer:', customer.customer_code);
}

async function handleInvoiceEvents(supabase: any, event: string, data: any) {
  console.log('Processing invoice event:', event, data);
  
  if (event === 'invoice.payment_failed') {
    // Handle failed payment
    const { customer } = data;
    
    // Update subscription status
    await supabase
      .from('subscriptions')
      .update({ 
        status: 'past_due',
        updated_at: new Date().toISOString()
      })
      .eq('paystack_customer_code', customer.customer_code);

    // Create notification
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('paystack_customer_code', customer.customer_code)
      .single();

    if (subscription) {
      await supabase.from('notifications').insert({
        user_id: subscription.user_id,
        title: 'Échec de paiement',
        message: 'Votre paiement d\'abonnement a échoué. Veuillez mettre à jour votre méthode de paiement.',
        type: 'payment_failed'
      });
    }
  }
}