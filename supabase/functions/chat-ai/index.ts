import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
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

    // Vérifier l'abonnement payant de l'utilisateur
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan, status')
      .eq('user_id', userId)
      .eq('status', 'active')
      .maybeSingle();

    // Bloquer si pas d'abonnement payant (trial ne compte pas)
    if (!subscription || subscription.plan === 'trial_breeder') {
      return new Response(
        JSON.stringify({ error: 'Abonnement payant requis pour utiliser l\'assistant IA' }), 
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get user roles
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    const roles = userRoles?.map(r => r.role) || [];
    const isBreeder = roles.includes('eleveur');
    const isAdmin = roles.includes('admin');
    const isBuyer = roles.includes('acheteur');

    // Get user profile info
    const { data: profile } = await supabase
      .from('profiles')
      .select('username, full_name')
      .eq('user_id', userId)
      .single();

    // Prepare conversation context
    let roleContext = '';
    if (isAdmin) {
      roleContext = `L'utilisateur est ADMINISTRATEUR de la plateforme. Il gère les organisations, les utilisateurs et la modération.`;
    } else if (isBreeder) {
      roleContext = `L'utilisateur est ÉLEVEUR. Il peut créer des annonces, gérer son stock, suivre ses ventes et communiquer avec les acheteurs.`;
    } else if (isBuyer) {
      roleContext = `L'utilisateur est ACHETEUR. Il recherche des volailles, passe des commandes et communique avec les éleveurs.`;
    } else {
      roleContext = `L'utilisateur est nouveau sur la plateforme.`;
    }

    const systemPrompt = `Tu es l'assistant IA d'Easy-Volaille, une plateforme de commerce de volaille en Côte d'Ivoire.

CONTEXTE UTILISATEUR:
${roleContext}
Nom: ${profile?.full_name || profile?.username || 'Utilisateur'}

FONCTIONNALITÉS DE LA PLATEFORME:
- Création et gestion d'annonces (éleveurs uniquement)
- Recherche et commande de volailles (tous)
- Messagerie entre éleveurs et acheteurs
- Gestion des commandes (statuts: en attente, acceptée, livrée, réceptionnée)
- Système de notation et avis
- Abonnements pour les éleveurs (Trial, Standard, Premium, Enterprise)
- Gestion du stock en temps réel

TON RÔLE:
1. AIDE À L'UTILISATION:
   - Expliquer comment utiliser les fonctionnalités de la plateforme
   - Guider dans les étapes (création annonce, confirmation livraison, etc.)
   - Résoudre les problèmes courants

2. CONSEILS AVICOLES:
   - Bonnes pratiques d'élevage
   - Santé des volailles
   - Alimentation
   - Gestion d'un élevage rentable

3. SUGGESTIONS D'ACTIONS:
   Quand c'est pertinent, suggère des actions concrètes en utilisant ce format:
   [ACTION: type_action | label]
   
   Types d'actions disponibles:
   - CREATE_LISTING: Créer une nouvelle annonce
   - VIEW_ORDERS: Voir les commandes
   - VIEW_MESSAGES: Accéder à la messagerie
   - SEARCH_LISTINGS: Rechercher des annonces
   - VIEW_PROFILE: Voir/modifier le profil
   - VIEW_ORGANIZATIONS: Gérer les organisations (éleveurs)
   - VIEW_SUBSCRIPTION: Voir les abonnements (éleveurs)
   - CONTACT_SUPPORT: Contacter le support
   
   Exemple: "Pour créer une annonce, [ACTION: CREATE_LISTING | Créer une annonce] dès maintenant."

INSTRUCTIONS:
- Réponds en français de Côte d'Ivoire
- Sois précis et pratique
- Adapte tes réponses au rôle de l'utilisateur
- Si tu ne sais pas, dis-le clairement et propose de contacter le support
- Suggère des actions quand c'est pertinent
- Reste focused sur Easy-Volaille et l'aviculture`;

    // Save user message to database
    await supabase
      .from('chat_messages')
      .insert({
        user_id: userId,
        message: message,
        response: null
      });

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI Gateway Error:', errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Limite de requêtes atteinte. Veuillez patienter quelques instants.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Crédits insuffisants. Veuillez contacter le support.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI Gateway Error: ${response.status}`);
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