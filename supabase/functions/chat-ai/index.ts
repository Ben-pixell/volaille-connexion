import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, userId } = await req.json();

    if (!message || !userId) {
      return new Response(
        JSON.stringify({ error: 'Message et userId requis' }), 
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // Save user message to database
    await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        message: message,
        response: null
      });

    // Prepare conversation context
    const systemPrompt = `Tu es un assistant expert en aviculture pour Easy-Volaille, une plateforme de commerce de volaille en Côte d'Ivoire.

CONTEXTE:
- Easy-Volaille connecte les éleveurs de volailles aux acheteurs 
- Les utilisateurs peuvent être des éleveurs (qui vendent) ou des acheteurs (restaurants, grossistes, particuliers)
- La plateforme permet de créer des annonces, passer des commandes, et communiquer directement

TON RÔLE:
- Aide les utilisateurs avec des questions sur l'élevage de volaille
- Conseille sur les bonnes pratiques d'élevage (alimentation, santé, logement)  
- Informe sur les prix du marché et les tendances
- Guide les utilisateurs sur l'utilisation de la plateforme
- Réponds aux questions sur les types de volaille (poulets de chair, pondeuses, pintades, canards, dindes)

EXPERTISE:
- Techniques d'élevage modernes
- Prévention et traitement des maladies aviaires
- Nutrition et alimentation des volailles
- Gestion d'un élevage rentable
- Réglementation et bonnes pratiques en Côte d'Ivoire

INSTRUCTIONS:
- Réponds toujours en français
- Sois précis et pratique dans tes conseils
- Si tu ne connais pas une information spécifique, dis-le clairement
- Encourage l'utilisation des fonctionnalités de la plateforme quand pertinent
- Reste focused sur l'aviculture et Easy-Volaille`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API Error:', await response.text());
      throw new Error(`OpenAI API Error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content || 'Désolé, je ne peux pas répondre pour le moment.';

    // Update the message in database with AI response
    await supabase
      .from('chat_messages')
      .update({ response: aiResponse })
      .eq('user_id', userId)
      .eq('message', message)
      .is('response', null);

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in chat-ai function:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Erreur interne du serveur' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});