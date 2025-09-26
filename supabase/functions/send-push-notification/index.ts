import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Clés VAPID (en production, utilisez des variables d'environnement)
const VAPID_KEYS = {
  publicKey: 'BEl62iUYgUivxIkv69yViEuiBIa40HI0DLLuxN4MsNyR9BfL3TjHrt30WvM2RITE6SRVjyFXFBOVPeNlVcaFHRnoI4E',
  privateKey: 'fVxgJFyezJfLxD5M2NzBsepK7L9UdW2cjrGQrpG4gnk'
};

interface NotificationPayload {
  user_id: string;
  title: string;
  body: string;
  url?: string;
  conversation_id?: string;
  message_id?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const payload: NotificationPayload = await req.json();
    console.log('Sending push notification to user:', payload.user_id);

    // Récupérer les abonnements push de l'utilisateur
    const { data: subscriptions, error: fetchError } = await supabaseClient
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', payload.user_id)
      .eq('is_active', true);

    if (fetchError) {
      console.error('Error fetching subscriptions:', fetchError);
      throw fetchError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('No active subscriptions found for user:', payload.user_id);
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Aucun abonnement actif trouvé'
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    console.log(`Found ${subscriptions.length} subscription(s) for user`);

    // Préparer le payload de notification
    const notificationPayload = {
      title: payload.title,
      body: payload.body,
      url: payload.url || '/messages',
      conversation_id: payload.conversation_id,
      message_id: payload.message_id,
      tag: 'message-notification'
    };

    // Envoyer les notifications à tous les abonnements
    const promises = subscriptions.map(async (subscription) => {
      try {
        console.log('Sending to endpoint:', subscription.endpoint);
        
        // Créer la notification Web Push
        const response = await sendWebPushNotification(
          subscription.endpoint,
          subscription.p256dh_key,
          subscription.auth_key,
          notificationPayload
        );

        if (!response.ok) {
          console.error(`Failed to send notification: ${response.status} ${response.statusText}`);
          
          // Si l'abonnement est invalide (410 Gone), le marquer comme inactif
          if (response.status === 410) {
            await supabaseClient
              .from('push_subscriptions')
              .update({ is_active: false })
              .eq('id', subscription.id);
          }
        } else {
          console.log('Notification sent successfully');
        }

        return response.ok;
      } catch (error) {
        console.error('Error sending to subscription:', error);
        return false;
      }
    });

    const results = await Promise.all(promises);
    const successCount = results.filter(Boolean).length;

    console.log(`Sent ${successCount}/${subscriptions.length} notifications successfully`);

    return new Response(
      JSON.stringify({ 
        success: true,
        sent: successCount,
        total: subscriptions.length
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error('Error in send-push-notification function:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: { 
          'Content-Type': 'application/json', 
          ...corsHeaders 
        },
      }
    );
  }
};

// Fonction pour envoyer une notification Web Push
async function sendWebPushNotification(
  endpoint: string,
  p256dhKey: string,
  authKey: string,
  payload: any
): Promise<Response> {
  // Convertir les clés base64 en Uint8Array
  const p256dh = base64ToUint8Array(p256dhKey);
  const auth = base64ToUint8Array(authKey);
  
  // Créer le payload chiffré (implémentation simplifiée)
  const payloadString = JSON.stringify(payload);
  const payloadBuffer = new TextEncoder().encode(payloadString);

  // En production, vous devriez implémenter le chiffrement Web Push complet
  // Pour cette démo, nous utilisons une version simplifiée
  
  const vapidHeader = createVapidHeader(endpoint);
  
  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      'Authorization': vapidHeader,
      'TTL': '86400'
    },
    body: payloadBuffer
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function createVapidHeader(endpoint: string): string {
  // Implémentation simplifiée du header VAPID
  // En production, utilisez une vraie bibliothèque Web Push
  const audience = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 24 * 60 * 60; // 24h
  
  // JWT simplifié (en production, utilisez une vraie lib JWT)
  const header = btoa(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = btoa(JSON.stringify({ 
    aud: audience, 
    exp: exp, 
    sub: 'mailto:noreply@volaille-connexion.com' 
  }));
  
  return `vapid t=${header}.${claims}.signature, k=${VAPID_KEYS.publicKey}`;
}

serve(handler);