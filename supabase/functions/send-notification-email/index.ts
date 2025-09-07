import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationEmailRequest {
  to: string;
  title: string;
  message: string;
  type: string;
  orderId?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, title, message, type, orderId }: NotificationEmailRequest = await req.json();

    if (!to || !title || !message) {
      return new Response(
        JSON.stringify({ error: "Email, titre et message requis" }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Determine email template based on notification type
    let subject = title;
    let htmlContent = getEmailTemplate(title, message, type, orderId);

    const emailResponse = await resend.emails.send({
      from: "Easy-Volaille <notifications@resend.dev>",
      to: [to],
      subject: subject,
      html: htmlContent,
    });

    console.log("Notification email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      messageId: emailResponse.data?.id 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-notification-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

function getEmailTemplate(title: string, message: string, type: string, orderId?: string): string {
  const baseStyle = `
    <style>
      body { 
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
        line-height: 1.6; 
        margin: 0; 
        padding: 0; 
        background-color: #f5f5f5; 
      }
      .container { 
        max-width: 600px; 
        margin: 0 auto; 
        background-color: white; 
        padding: 20px; 
        border-radius: 8px; 
        box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
        margin-top: 20px;
      }
      .header { 
        text-align: center; 
        padding: 20px 0; 
        border-bottom: 2px solid #22c55e; 
        margin-bottom: 30px;
      }
      .logo { 
        color: #22c55e; 
        font-size: 24px; 
        font-weight: bold; 
        margin-bottom: 10px;
      }
      .notification-icon {
        font-size: 48px;
        margin: 20px 0;
      }
      .title { 
        color: #333; 
        font-size: 20px; 
        margin-bottom: 15px; 
      }
      .message { 
        color: #666; 
        font-size: 16px; 
        margin-bottom: 25px; 
        background-color: #f8f9fa;
        padding: 15px;
        border-radius: 6px;
        border-left: 4px solid #22c55e;
      }
      .cta-button { 
        display: inline-block; 
        background-color: #22c55e; 
        color: white; 
        padding: 12px 24px; 
        text-decoration: none; 
        border-radius: 6px; 
        font-weight: bold; 
        margin: 20px 0;
      }
      .footer { 
        text-align: center; 
        padding: 20px 0; 
        margin-top: 30px; 
        border-top: 1px solid #eee; 
        color: #888; 
        font-size: 14px;
      }
      .order-info {
        background-color: #f0f9ff;
        border: 1px solid #bae6fd;
        border-radius: 6px;
        padding: 15px;
        margin: 20px 0;
      }
    </style>
  `;

  const getIcon = (notificationType: string) => {
    switch (notificationType) {
      case 'order_new': return '🛒';
      case 'order_confirmed': return '✅';
      case 'order_status_update': return '📦';
      default: return '🔔';
    }
  };

  const getDashboardUrl = () => {
    return 'https://votre-app.lovable.app/dashboard'; // Remplacer par l'URL réelle
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      ${baseStyle}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">🐔 Easy-Volaille</div>
          <div class="notification-icon">${getIcon(type)}</div>
        </div>
        
        <h1 class="title">${title}</h1>
        
        <div class="message">
          ${message}
        </div>
        
        ${orderId ? `
          <div class="order-info">
            <strong>📋 Référence de commande:</strong> #${orderId.substring(0, 8)}
          </div>
        ` : ''}
        
        <div style="text-align: center;">
          <a href="${getDashboardUrl()}" class="cta-button">
            Voir dans le Dashboard
          </a>
        </div>
        
        <div class="footer">
          <p>
            Cet email a été envoyé automatiquement par Easy-Volaille.<br>
            Pour toute question, contactez notre support.
          </p>
          <p style="font-size: 12px; color: #aaa;">
            Easy-Volaille - La plateforme de référence pour le commerce de volaille en Côte d'Ivoire
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

serve(handler);