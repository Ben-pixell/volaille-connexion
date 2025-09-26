import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, Settings, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAutomation } from "@/hooks/useAutomation";

interface AutomationSettings {
  id: string;
  feature_name: string;
  is_enabled: boolean;
  schedule: string;
  last_run: string | null;
  next_run: string | null;
  settings: {
    days_after_delivery: number;
    send_notifications: boolean;
    send_emails: boolean;
    max_reminders_per_order: number;
  };
}

export const AutomationManager = () => {
  const [settings, setSettings] = useState<AutomationSettings | null>(null);
  const { toast } = useToast();
  const { 
    loading, 
    loadAutomationSettings, 
    updateAutomationSettings, 
    testAutomation 
  } = useAutomation();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const data = await loadAutomationSettings('review_reminders');
    setSettings(data);
  };

  const updateSettings = async (updatedSettings: Partial<AutomationSettings>) => {
    if (!settings) return;

    const success = await updateAutomationSettings(settings.id, updatedSettings);
    if (success) {
      setSettings({ ...settings, ...updatedSettings });
    }
  };

  const testReminders = async () => {
    try {
      const result = await testAutomation('review-reminders');
      if (result) {
        toast({
          title: "Test des relances terminé",
          description: `${result.notificationsSent || 0} notifications envoyées`,
        });
      }
    } catch (error) {
      // Error already handled in useAutomation hook
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Chargement...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!settings) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center text-muted-foreground">
            <AlertCircle className="h-6 w-6 mr-2" />
            Paramètres d'automatisation non trouvés
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Relances d'avis automatiques
            {settings.is_enabled ? (
              <Badge variant="default" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Activé
              </Badge>
            ) : (
              <Badge variant="secondary">Désactivé</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status and Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="automation-toggle">Automatisation des relances</Label>
              <p className="text-sm text-muted-foreground">
                Active l'envoi automatique de relances d'avis
              </p>
            </div>
            <Switch
              id="automation-toggle"
              checked={settings.is_enabled}
              onCheckedChange={(enabled) => 
                updateSettings({ is_enabled: enabled })
              }
              disabled={loading}
            />
          </div>

          {/* Schedule */}
          <div className="space-y-2">
            <Label>Planification (format cron)</Label>
            <Input
              value={settings.schedule}
              onChange={(e) => 
                setSettings({ ...settings, schedule: e.target.value })
              }
              placeholder="0 10 * * *"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Actuellement: {settings.schedule} (tous les jours à 10h UTC)
            </p>
          </div>

          {/* Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Jours après livraison</Label>
              <Input
                type="number"
                value={settings.settings.days_after_delivery}
                onChange={(e) => 
                  updateSettings({
                    settings: {
                      ...settings.settings,
                      days_after_delivery: parseInt(e.target.value)
                    }
                  })
                }
                disabled={loading}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Max relances par commande</Label>
              <Input
                type="number"
                value={settings.settings.max_reminders_per_order}
                onChange={(e) => 
                  updateSettings({
                    settings: {
                      ...settings.settings,
                      max_reminders_per_order: parseInt(e.target.value)
                    }
                  })
                }
                disabled={loading}
              />
            </div>
          </div>

          {/* Notifications Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <Label>Notifications dans l'app</Label>
              <p className="text-sm text-muted-foreground">
                Envoyer des notifications push aux utilisateurs
              </p>
            </div>
            <Switch
              checked={settings.settings.send_notifications}
              onCheckedChange={(enabled) => 
                updateSettings({
                  settings: {
                    ...settings.settings,
                    send_notifications: enabled
                  }
                })
              }
              disabled={loading}
            />
          </div>

          {/* Last Run Info */}
          {settings.last_run && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>Dernière exécution:</strong> {new Date(settings.last_run).toLocaleString('fr-FR')}
              </p>
              {settings.next_run && (
                <p className="text-sm text-muted-foreground">
                  <strong>Prochaine exécution:</strong> {new Date(settings.next_run).toLocaleString('fr-FR')}
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              onClick={testReminders}
              disabled={loading}
              variant="outline"
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Test manuel
            </Button>
            
            <Button
              onClick={() => updateSettings({ schedule: settings.schedule })}
              disabled={loading}
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Settings className="h-4 w-4 mr-2" />
              Sauvegarder
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};