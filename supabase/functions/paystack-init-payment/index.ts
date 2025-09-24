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

interface PaymentRequest {
  planId?: string;
  amount?: number;
  description?: string;
  organizationId?: string;
  type: 'subscription' | 'one_time';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting Paystack payment initialization...');

    if (!paystackSecretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not configured');
    }

    // Create Supabase client with service role for secure operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // Get the authenticated user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header provided');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    console.log('User authenticated:', user.id);

    const { planId, amount, description, organizationId, type }: PaymentRequest = await req.json();

    if (!planId && !amount) {
      throw new Error('Either planId or amount is required');
    }

    let finalAmount = amount;
    let planCode = null;
    let paymentDescription = description || 'Paiement Easy-Volaille';

    // If planId is provided, get plan details
    if (planId) {
      const { data: plan, error: planError } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('id', planId)
        .single();

      if (planError || !plan) {
        throw new Error('Plan not found');
      }

      finalAmount = plan.price;
      planCode = plan.paystack_plan_code;
      paymentDescription = `Abonnement ${plan.name}`;
      
      console.log('Plan found:', plan.name, 'Amount:', finalAmount);
    }

    // Get user profile for customer info
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Generate unique reference
    const reference = `EV_${Date.now()}_${user.id.slice(0, 8)}`;

    // Create transaction record
    const { error: transactionError } = await supabase
      .from('payment_transactions')
      .insert({
        user_id: user.id,
        organization_id: organizationId,
        reference: reference,
        amount: finalAmount,
        currency: 'XOF',
        status: 'pending',
        description: paymentDescription,
        metadata: {
          type,
          plan_id: planId,
          plan_code: planCode
        }
      });

    if (transactionError) {
      console.error('Error creating transaction:', transactionError);
      throw new Error('Failed to create transaction record');
    }

    console.log('Transaction created with reference:', reference);

    // Prepare Paystack initialization data
    const paystackData = {
      email: user.email,
      amount: Math.round((finalAmount || 0) * 100), // Paystack expects amount in kobo (for XOF)
      currency: 'XOF',
      reference: reference,
      callback_url: `${req.headers.get('origin')}/payment-success`,
      metadata: {
        user_id: user.id,
        organization_id: organizationId,
        plan_id: planId,
        type: type,
        full_name: profile?.full_name || 'Utilisateur Easy-Volaille'
      },
      channels: ['card', 'mobile_money', 'bank_transfer'],
      ...(planCode && type === 'subscription' && { plan: planCode })
    };

    console.log('Initializing Paystack payment with data:', {
      ...paystackData,
      amount: paystackData.amount / 100 // Log actual amount in XOF
    });

    // Initialize payment with Paystack
    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(paystackData)
    });

    if (!paystackResponse.ok) {
      const errorData = await paystackResponse.text();
      console.error('Paystack API Error:', errorData);
      throw new Error(`Paystack API Error: ${paystackResponse.status}`);
    }

    const paystackResult = await paystackResponse.json();

    if (!paystackResult.status) {
      console.error('Paystack initialization failed:', paystackResult.message);
      throw new Error(paystackResult.message);
    }

    console.log('Paystack payment initialized successfully');

    // Update transaction with Paystack reference
    await supabase
      .from('payment_transactions')
      .update({ paystack_reference: paystackResult.data.reference })
      .eq('reference', reference);

    return new Response(JSON.stringify({
      success: true,
      data: {
        authorization_url: paystackResult.data.authorization_url,
        access_code: paystackResult.data.access_code,
        reference: paystackResult.data.reference
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in paystack-init-payment:', error);
    return new Response(JSON.stringify({ 
      success: false,
      error: error?.message || 'Une erreur est survenue'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});