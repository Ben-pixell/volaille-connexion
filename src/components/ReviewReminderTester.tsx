import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, Bell, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const ReviewReminderTester = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const { toast } = useToast();

  const testReminders = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('review-reminders', {
        body: { test: true }
      });

      if (error) throw error;

      setLastResult(data);
      toast({
        title: "Test des relances terminé",
        description: `${data.notificationsSent} notifications et ${data.emailsSent} emails envoyés`,
      });
    } catch (error: any) {
      console.error('Error testing reminders:', error);
      toast({
        title: "Erreur lors du test",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Test des relances d'avis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Testez le système de relance pour encourager les clients à laisser des avis
          après leurs commandes reçues.
        </p>
        
        <Button 
          onClick={testReminders} 
          disabled={isLoading}
          className="w-full"
        >
          {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Tester les relances
        </Button>

        {lastResult && (
          <div className="space-y-2 p-4 bg-muted rounded-lg">
            <h4 className="font-medium">Dernier résultat :</h4>
            <div className="flex gap-2">
              <Badge variant="secondary" className="gap-1">
                <Bell className="h-3 w-3" />
                {lastResult.notificationsSent} notifications
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <Mail className="h-3 w-3" />
                {lastResult.emailsSent} emails
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {lastResult.ordersProcessed} commandes vérifiées
            </p>
          </div>
        )}
        
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• <strong>Automatisation:</strong> Activée (tous les jours à 10h UTC)</p>
          <p>• <strong>Délai:</strong> Commandes reçues il y a + de 3 jours</p>
          <p>• <strong>Condition:</strong> Uniquement si aucun avis n'a été laissé</p>
          <p>• <strong>Type:</strong> Notifications internes (emails désactivés)</p>
        </div>
      </CardContent>
    </Card>
  );
};