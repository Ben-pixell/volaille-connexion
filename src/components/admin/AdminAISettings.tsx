import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Bot, Save, RotateCw, TrendingUp, MessageSquare, Users } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface AIConfig {
  id: string;
  system_prompt: string;
  model: string;
  max_tokens: number;
  is_enabled: boolean;
  updated_at: string;
}

interface AIStats {
  totalMessages: number;
  activeUsers: number;
  avgResponseTime: number;
}

export const AdminAISettings = () => {
  const [config, setConfig] = useState<AIConfig | null>(null);
  const [stats, setStats] = useState<AIStats>({ totalMessages: 0, activeUsers: 0, avgResponseTime: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('ai_assistant_config')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (data) setConfig(data);
    } catch (error: any) {
      console.error('Error fetching AI config:', error);
      toast.error('Erreur lors du chargement de la configuration');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Fetch total messages
      const { count: totalMessages } = await supabase
        .from('chat_messages')
        .select('*', { count: 'exact', head: true });

      // Fetch active users (users who sent messages in last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const { data: activeUsersData } = await supabase
        .from('chat_messages')
        .select('user_id')
        .gte('created_at', sevenDaysAgo.toISOString());

      const uniqueUsers = new Set(activeUsersData?.map(m => m.user_id)).size;

      setStats({
        totalMessages: totalMessages || 0,
        activeUsers: uniqueUsers,
        avgResponseTime: 0 // Can be calculated from edge function logs if needed
      });
    } catch (error: any) {
      console.error('Error fetching AI stats:', error);
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchStats();
  }, []);

  const handleSave = async () => {
    if (!config) return;

    try {
      setSaving(true);
      const { error } = await supabase
        .from('ai_assistant_config')
        .update({
          system_prompt: config.system_prompt,
          model: config.model,
          max_tokens: config.max_tokens,
          is_enabled: config.is_enabled,
          updated_at: new Date().toISOString()
        })
        .eq('id', config.id);

      if (error) throw error;

      toast.success('Configuration sauvegardée avec succès');
      await fetchConfig();
    } catch (error: any) {
      console.error('Error saving AI config:', error);
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!config) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Bot className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Configuration non trouvée</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalMessages}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Utilisateurs Actifs (7j)</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Statut</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {config.is_enabled ? (
                <span className="text-green-600">Actif</span>
              ) : (
                <span className="text-red-600">Inactif</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                Configuration de l'Assistant IA
              </CardTitle>
              <CardDescription>
                Gérez le comportement et les paramètres de l'assistant IA
              </CardDescription>
            </div>
            <Button onClick={fetchConfig} variant="outline" size="sm">
              <RotateCw className="h-4 w-4 mr-2" />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable/Disable */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="is_enabled">Activer l'assistant IA</Label>
              <p className="text-sm text-muted-foreground">
                Permet aux utilisateurs avec un abonnement payant d'utiliser l'assistant
              </p>
            </div>
            <Switch
              id="is_enabled"
              checked={config.is_enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, is_enabled: checked })
              }
            />
          </div>

          <Separator />

          {/* Model Selection */}
          <div className="space-y-2">
            <Label htmlFor="model">Modèle IA</Label>
            <Select
              value={config.model}
              onValueChange={(value) => setConfig({ ...config, model: value })}
            >
              <SelectTrigger id="model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="google/gemini-2.5-flash">Gemini 2.5 Flash (Recommandé)</SelectItem>
                <SelectItem value="google/gemini-2.5-pro">Gemini 2.5 Pro (Plus puissant)</SelectItem>
                <SelectItem value="google/gemini-2.5-flash-lite">Gemini 2.5 Flash Lite (Plus rapide)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Le modèle utilisé pour générer les réponses
            </p>
          </div>

          {/* Max Tokens */}
          <div className="space-y-2">
            <Label htmlFor="max_tokens">Tokens Maximum</Label>
            <Input
              id="max_tokens"
              type="number"
              min={100}
              max={4000}
              value={config.max_tokens}
              onChange={(e) =>
                setConfig({ ...config, max_tokens: parseInt(e.target.value) })
              }
            />
            <p className="text-sm text-muted-foreground">
              Longueur maximale des réponses (500-2000 caractères environ)
            </p>
          </div>

          <Separator />

          {/* System Prompt */}
          <div className="space-y-2">
            <Label htmlFor="system_prompt">Prompt Système</Label>
            <Textarea
              id="system_prompt"
              value={config.system_prompt}
              onChange={(e) =>
                setConfig({ ...config, system_prompt: e.target.value })
              }
              rows={20}
              className="font-mono text-sm"
            />
            <p className="text-sm text-muted-foreground">
              Instructions système pour l'assistant IA. Utilisez {"{roleContext}"} et {"{userName}"} pour insérer dynamiquement les informations de l'utilisateur.
            </p>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-2 pt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <RotateCw className="h-4 w-4 mr-2 animate-spin" />
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Sauvegarder
                </>
              )}
            </Button>
          </div>

          {/* Last Updated */}
          {config.updated_at && (
            <p className="text-xs text-muted-foreground text-right">
              Dernière modification: {new Date(config.updated_at).toLocaleString('fr-FR')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
