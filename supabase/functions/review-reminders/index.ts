import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0'
import { Resend } from "npm:resend@4.0.0";
import { renderAsync } from 'npm:@react-email/components@0.0.22'
import React from 'npm:react@18.3.1'
import { ReviewReminderEmail } from './_templates/review-reminder.tsx'

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const resendApiKey = Deno.env.get('RESEND_API_KEY')!

const supabase = createClient(supabaseUrl, supabaseServiceKey)
const resend = new Resend(resendApiKey)

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting review reminders process...");

    // Récupérer les commandes reçues il y a plus de 3 jours sans avis
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const { data: ordersWithoutReviews, error: ordersError } = await supabase
      .from('orders_detailed')
      .select(`
        id,
        buyer_id,
        buyer_name,
        seller_organization_id,
        seller_name,
        total_amount,
        received_at,
        created_at
      `)
      .eq('status', 'received')
      .lt('received_at', threeDaysAgo.toISOString())
      .not('buyer_id', 'is', null);

    if (ordersError) {
      console.error('Error fetching orders:', ordersError);
      throw ordersError;
    }

    console.log(`Found ${ordersWithoutReviews?.length || 0} orders to check for reviews`);

    if (!ordersWithoutReviews || ordersWithoutReviews.length === 0) {
      return new Response(
        JSON.stringify({ message: "No orders to process", count: 0 }),
        { 
          status: 200, 
          headers: { "Content-Type": "application/json", ...corsHeaders } 
        }
      );
    }

    let notificationsSent = 0;
    let emailsSent = 0;

    for (const order of ordersWithoutReviews) {
      try {
        // Vérifier si l'utilisateur a déjà un avis pour cette organisation
        const { data: existingReview } = await supabase
          .from('reviews')
          .select('id')
          .eq('reviewer_id', order.buyer_id)
          .eq('organization_id', order.seller_organization_id)
          .single();

        if (existingReview) {
          console.log(`User ${order.buyer_id} already has review for organization ${order.seller_organization_id}`);
          continue;
        }

        // Vérifier si on a déjà envoyé des relances pour cette commande
        const { data: existingReminders } = await supabase
          .from('review_reminders')
          .select('reminder_type')
          .eq('order_id', order.id)
          .eq('buyer_id', order.buyer_id);

        const hasNotificationReminder = existingReminders?.some(r => r.reminder_type === 'notification');
        const hasEmailReminder = existingReminders?.some(r => r.reminder_type === 'email');

        // Récupérer l'email de l'utilisateur
        const { data: userData } = await supabase.auth.admin.getUserById(order.buyer_id);

        // Envoyer notification si pas encore fait
        if (!hasNotificationReminder) {
          const { error: notificationError } = await supabase
            .from('notifications')
            .insert({
              user_id: order.buyer_id,
              title: 'Partagez votre expérience !',
              message: `Comment s'est passée votre commande chez ${order.seller_name} ? Votre avis nous aide à améliorer nos services.`,
              type: 'review_reminder',
              related_order_id: order.id
            });

          if (!notificationError) {
            // Enregistrer la relance
            await supabase
              .from('review_reminders')
              .insert({
                order_id: order.id,
                buyer_id: order.buyer_id,
                organization_id: order.seller_organization_id,
                reminder_type: 'notification'
              });
            
            notificationsSent++;
            console.log(`Notification sent for order ${order.id}`);
          }
        }

        // Envoyer email si pas encore fait et email disponible
        if (!hasEmailReminder && userData?.user?.email) {
          const reviewUrl = `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/reviews-demo`;
          
          const emailHtml = await renderAsync(
            React.createElement(ReviewReminderEmail, {
              customerName: order.buyer_name || 'Client',
              organizationName: order.seller_name || 'Organisation',
              orderDate: new Date(order.created_at).toLocaleDateString('fr-FR'),
              orderAmount: order.total_amount?.toString() || '0',
              reviewUrl: reviewUrl
            })
          );

          const { error: emailError } = await resend.emails.send({
            from: 'AgroConnect <noreply@resend.dev>',
            to: [userData.user.email],
            subject: `Votre avis sur ${order.seller_name} nous intéresse !`,
            html: emailHtml,
          });

          if (!emailError) {
            // Enregistrer la relance email
            await supabase
              .from('review_reminders')
              .insert({
                order_id: order.id,
                buyer_id: order.buyer_id,
                organization_id: order.seller_organization_id,
                reminder_type: 'email'
              });
            
            emailsSent++;
            console.log(`Email sent for order ${order.id} to ${userData.user.email}`);
          } else {
            console.error(`Email error for order ${order.id}:`, emailError);
          }
        }

      } catch (orderError) {
        console.error(`Error processing order ${order.id}:`, orderError);
      }
    }

    const response = {
      message: "Review reminders processed successfully",
      ordersProcessed: ordersWithoutReviews.length,
      notificationsSent,
      emailsSent
    };

    console.log("Review reminders process completed:", response);

    return new Response(
      JSON.stringify(response),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error: any) {
    console.error("Error in review-reminders function:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);