import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, UserPlus, Shield, Crown } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const AdminUserManagement = () => {
  const [breederEmail, setBreederEmail] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loading, setLoading] = useState({ breeder: false, admin: false, firstAdmin: false });
  const { toast } = useToast();

  const promoteToBreeder = async () => {
    if (!breederEmail.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir un email",
        variant: "destructive"
      });
      return;
    }

    setLoading(prev => ({ ...prev, breeder: true }));
    try {
      const { data, error } = await supabase.rpc('promote_to_breeder', {
        user_email: breederEmail
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: "Succès",
          description: response.message || 'Utilisateur promu éleveur avec succès'
        });
        setBreederEmail('');
      } else {
        toast({
          title: "Erreur",
          description: response.error || 'Une erreur est survenue',
          variant: "destructive"
        });
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(prev => ({ ...prev, breeder: false }));
    }
  };

  const promoteToAdmin = async () => {
    if (!adminEmail.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir un email",
        variant: "destructive"
      });
      return;
    }

    setLoading(prev => ({ ...prev, admin: true }));
    try {
      const { data, error } = await supabase.rpc('promote_to_admin', {
        user_email: adminEmail
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: "Succès",
          description: response.message || 'Utilisateur promu administrateur avec succès'
        });
        setAdminEmail('');
      } else {
        toast({
          title: "Erreur",
          description: response.error || 'Une erreur est survenue',
          variant: "destructive"
        });
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(prev => ({ ...prev, admin: false }));
    }
  };

  const becomeFirstAdmin = async () => {
    setLoading(prev => ({ ...prev, firstAdmin: true }));
    try {
      // Utiliser la fonction promote_to_admin pour s'auto-promouvoir
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user?.email) {
        throw new Error('Utilisateur non connecté');
      }

      const { data, error } = await supabase.rpc('promote_to_admin', {
        user_email: user.email
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: "Succès",
          description: 'Vous êtes maintenant administrateur'
        });
        // Recharger la page pour appliquer le nouveau rôle
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast({
          title: "Information",
          description: response.error || 'Action non disponible',
          variant: "default"
        });
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(prev => ({ ...prev, firstAdmin: false }));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Gestion des Utilisateurs
        </CardTitle>
        <CardDescription>
          Promotion d'utilisateurs et gestion des rôles système
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Devenir le premier admin */}
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>Première connexion ? Devenez administrateur système.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={becomeFirstAdmin}
                disabled={loading.firstAdmin}
                className="ml-4"
              >
                <Crown className="h-4 w-4 mr-2" />
                {loading.firstAdmin ? 'Traitement...' : 'Premier Admin'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>

        <Separator />

        {/* Promouvoir en éleveur */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-green-600" />
            <Label className="text-sm font-medium">Promouvoir en Éleveur</Label>
            <Badge variant="secondary">Éleveur</Badge>
          </div>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="email@exemple.com"
              value={breederEmail}
              onChange={(e) => setBreederEmail(e.target.value)}
              disabled={loading.breeder}
            />
            <Button
              onClick={promoteToBreeder}
              disabled={loading.breeder || !breederEmail.trim()}
            >
              {loading.breeder ? 'Promotion...' : 'Promouvoir'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Permet de créer des annonces et gérer une organisation
          </p>
        </div>

        <Separator />

        {/* Promouvoir en admin */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-red-600" />
            <Label className="text-sm font-medium">Promouvoir en Administrateur</Label>
            <Badge variant="destructive">Admin</Badge>
          </div>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="email@exemple.com"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              disabled={loading.admin}
            />
            <Button
              variant="destructive"
              onClick={promoteToAdmin}
              disabled={loading.admin || !adminEmail.trim()}
            >
              {loading.admin ? 'Promotion...' : 'Promouvoir'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Accès complet à l'administration système et aux corrections
          </p>
        </div>
      </CardContent>
    </Card>
  );
};