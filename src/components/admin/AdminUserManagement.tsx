import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AlertCircle, UserPlus, Shield, Crown, MoreHorizontal, Eye, Ban, UserCheck, History, Mail } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const AdminUserManagement = () => {
  const [breederEmail, setBreederEmail] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loading, setLoading] = useState({ breeder: false, admin: false, firstAdmin: false });
  const [searchEmail, setSearchEmail] = useState('');
  const { toast } = useToast();

  // Utilisateurs d'exemple pour la démonstration
  const recentUsers = [
    {
      id: '1',
      email: 'user1@example.com',
      username: 'utilisateur1',
      full_name: 'Jean Dupont',
      roles: ['acheteur'],
      created_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      status: 'active'
    },
    {
      id: '2',
      email: 'eleveur@example.com',
      username: 'eleveur1',
      full_name: 'Marie Martin',
      roles: ['eleveur'],
      created_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      status: 'active'
    }
  ];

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

        <Separator />

        {/* Section de recherche et gestion des utilisateurs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-blue-600" />
            <Label className="text-sm font-medium">Gestion des Utilisateurs Existants</Label>
          </div>
          
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Rechercher par email..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
            />
            <Button variant="outline">
              Rechercher
            </Button>
          </div>

          {/* Tableau des utilisateurs récents */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Utilisateurs Récents</CardTitle>
              <CardDescription>
                Derniers utilisateurs inscrits et leurs rôles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôles</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Inscription</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="font-medium">{user.full_name}</div>
                        <div className="text-sm text-muted-foreground">@{user.username}</div>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {user.roles.map((role) => (
                            <Badge 
                              key={role} 
                              variant={role === 'admin' ? 'destructive' : role === 'eleveur' ? 'default' : 'secondary'}
                            >
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.status === 'active' ? 'default' : 'destructive'}>
                          {user.status === 'active' ? 'Actif' : 'Banni'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {new Date(user.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              Voir profil
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Mail className="h-4 w-4 mr-2" />
                              Envoyer message
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <UserPlus className="h-4 w-4 mr-2" />
                              Promouvoir éleveur
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Shield className="h-4 w-4 mr-2" />
                              Promouvoir admin
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600">
                              <Ban className="h-4 w-4 mr-2" />
                              {user.status === 'active' ? 'Bannir utilisateur' : 'Débannir utilisateur'}
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <History className="h-4 w-4 mr-2" />
                              Historique actions
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </CardContent>
    </Card>
  );
};