import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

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
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const { message, context } = await req.json();

    if (!message) {
      throw new Error('Message is required');
    }

    console.log('Received chat request:', { message, context });

    // Create system prompt for poultry marketplace assistant
    const systemPrompt = `Tu es un assistant virtuel spécialisé pour Easy-Volaille, une plateforme de mise en relation entre éleveurs et acheteurs de volailles en Côte d'Ivoire.

Tu dois aider les utilisateurs avec :
- Questions sur l'élevage de volailles (poulets, canards, dindes, pintades, etc.)
- Conseils sur l'achat et la vente de volailles
- Informations sur les prix du marché
- Conseils nutritionnels et vétérinaires de base
- Navigation sur la plateforme
- Mise en relation entre éleveurs et acheteurs

Réponds en français, sois professionnel mais accessible, et n'hésite pas à demander des précisions si nécessaire.`;

    // Prepare messages for OpenAI
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ];

    // Add context if provided (previous conversation)
    if (context && Array.isArray(context)) {
      messages.splice(1, 0, ...context);
    }

    console.log('Calling OpenAI API with messages:', messages.length);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-2025-08-07',
        messages: messages,
        max_completion_tokens: 1000,
        stream: false
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error:', response.status, errorData);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('OpenAI API response received');
    
    const aiResponse = data.choices[0].message.content;

    return new Response(JSON.stringify({ 
      response: aiResponse,
      success: true 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in chat-ai function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});