import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, webhook-signature",
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const payload = await req.text();
    const headers = Object.fromEntries(req.headers);
    
    // Parse the webhook payload
    let webhookData;
    try {
      webhookData = JSON.parse(payload);
    } catch (e) {
      console.error("Failed to parse webhook payload:", e);
      return new Response("Invalid JSON", { status: 400, headers: corsHeaders });
    }

    console.log("Webhook reçu:", webhookData);

    // Handle signup confirmation email
    if (webhookData.type === 'signup' || webhookData.type === 'user.created') {
      const { user, email_data } = webhookData;
      
      if (user && user.email && email_data) {
        // Call our send-confirmation-email function
        const confirmationUrl = `${Deno.env.get('SUPABASE_URL')}/auth/v1/verify?token=${email_data.token_hash}&type=${email_data.email_action_type}&redirect_to=${email_data.redirect_to || Deno.env.get('SITE_URL') || 'http://localhost:3000'}`;
        
        const emailPayload = {
          email: user.email,
          confirmationUrl,
          name: user.user_metadata?.full_name || user.user_metadata?.name
        };

        // Send confirmation email via our email service
        const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-confirmation-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`,
          },
          body: JSON.stringify(emailPayload)
        });

        if (!emailResponse.ok) {
          console.error("Erreur envoi email:", await emailResponse.text());
        } else {
          console.log("Email de confirmation envoyé avec succès");
        }
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });

  } catch (error: any) {
    console.error("Erreur webhook:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);