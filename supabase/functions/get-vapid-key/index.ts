import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Générer les clés VAPID statiques (en production, utilisez des clés persistantes)
const VAPID_KEYS = {
  publicKey: 'BEl62iUYgUivxIkv69yViEuiBIa40HI0DLLuxN4MsNyR9BfL3TjHrt30WvM2RITE6SRVjyFXFBOVPeNlVcaFHRnoI4E',
  privateKey: 'fVxgJFyezJfLxD5M2NzBsepK7L9UdW2cjrGQrpG4gnk'
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Retourner la clé publique VAPID pour les abonnements push
    return new Response(
      JSON.stringify({ 
        publicKey: VAPID_KEYS.publicKey,
        success: true 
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
    console.error('Error in get-vapid-key function:', error);
    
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

serve(handler);