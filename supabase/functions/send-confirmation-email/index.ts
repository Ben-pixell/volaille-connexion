import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  email: string;
  confirmationUrl: string;
  name?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, confirmationUrl, name }: EmailRequest = await req.json();

    const emailResponse = await resend.emails.send({
      from: "Marketplace Volaille <onboarding@resend.dev>",
      to: [email],
      subject: "Confirmez votre adresse email",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              font-family: Arial, sans-serif; 
              padding: 20px;
              background-color: #f9fafb;
            }
            .card {
              background: white;
              padding: 40px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .header { 
              text-align: center; 
              margin-bottom: 30px; 
            }
            .title { 
              color: #1f2937; 
              font-size: 24px; 
              font-weight: bold; 
              margin-bottom: 10px; 
            }
            .button { 
              display: inline-block; 
              background-color: #059669; 
              color: white; 
              padding: 12px 24px; 
              text-decoration: none; 
              border-radius: 6px; 
              font-weight: 500;
              margin: 20px 0;
            }
            .footer { 
              color: #6b7280; 
              font-size: 14px; 
              margin-top: 30px; 
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="card">
              <div class="header">
                <h1 class="title">🐓 Bienvenue sur Marketplace Volaille</h1>
              </div>
              
              <p>Bonjour${name ? ` ${name}` : ''},</p>
              
              <p>Merci de vous être inscrit sur notre marketplace de volaille ! Pour finaliser votre inscription, veuillez confirmer votre adresse email en cliquant sur le bouton ci-dessous :</p>
              
              <div style="text-align: center;">
                <a href="${confirmationUrl}" class="button">
                  Confirmer mon email
                </a>
              </div>
              
              <p>Si le bouton ne fonctionne pas, vous pouvez également copier-coller ce lien dans votre navigateur :</p>
              <p style="word-break: break-all; color: #059669;">${confirmationUrl}</p>
              
              <div class="footer">
                <p>Ce lien expire dans 24 heures.</p>
                <p>Si vous n'avez pas créé de compte, vous pouvez ignorer cet email.</p>
                <p>© 2025 Marketplace Volaille</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Email de confirmation envoyé:", emailResponse);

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
    console.error("Erreur envoi email:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);