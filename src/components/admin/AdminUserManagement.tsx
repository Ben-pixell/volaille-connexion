import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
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
import { AlertCircle, UserPlus, Shield, Crown, MoreHorizontal, Eye, Ban, UserCheck, History, Mail, Search, RefreshCw, Clock, UserX } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface User {
  user_id: string;
  username: string;
  full_name: string;
  created_at: string;
  roles: string[];
  is_suspended?: boolean;
  suspension_until?: string;
}

interface UserProfile {
  user_id: string;
  username: string;
  full_name: string;
  city: string;
  whatsapp_phone?: string;
  avatar_url?: string;
  created_at: string;
}

export const AdminUserManagement = () => {
  const [breederEmail, setBreederEmail] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loading, setLoading] = useState({ breeder: false, admin: false, firstAdmin: false, users: false, search: false });
  const [searchEmail, setSearchEmail] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [banReason, setBanReason] = useState('');
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [userToBan, setUserToBan] = useState<User | null>(null);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [userToSuspend, setUserToSuspend] = useState<User | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendDuration, setSuspendDuration] = useState('24');
  const { toast } = useToast();

  const fetchUsers = async () => {
    setLoading(prev => ({ ...prev, users: true }));
    try {
      const { data, error } = await supabase.rpc('admin_list_users', { limit_count: 50 });
      
      if (error) throw error;
      
      // Récupérer les suspensions actives pour chaque utilisateur
      const userIds = data?.map((user: any) => user.user_id) || [];
      
      const { data: suspensions, error: suspensionError } = await supabase
        .from('user_suspensions')
        .select('user_id, suspended_until')
        .in('user_id', userIds)
        .eq('is_active', true)
        .gt('suspended_until', new Date().toISOString());

      if (suspensionError) throw suspensionError;

      const usersWithSuspensions = (data || []).map((user: any) => {
        const suspension = suspensions?.find(s => s.user_id === user.user_id);
        return {
          ...user,
          is_suspended: !!suspension,
          suspension_until: suspension?.suspended_until
        };
      });
      
      setUsers(usersWithSuspensions);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les utilisateurs: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, users: false }));
    }
  };

  const searchUsers = async () => {
    if (!searchEmail.trim()) {
      await fetchUsers();
      return;
    }

    setLoading(prev => ({ ...prev, search: true }));
    try {
      // Rechercher dans les profils par email/username
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, username, full_name, created_at')
        .or(`username.ilike.%${searchEmail}%,full_name.ilike.%${searchEmail}%`);

      if (profileError) throw profileError;

      // Récupérer les rôles pour chaque utilisateur trouvé
      const userIds = profiles?.map(p => p.user_id) || [];
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      if (rolesError) throw rolesError;

      const usersWithRoles: User[] = (profiles || []).map(profile => ({
        user_id: profile.user_id,
        username: profile.username,
        full_name: profile.full_name,
        created_at: profile.created_at,
        roles: roles?.filter(r => r.user_id === profile.user_id).map(r => r.role) || []
      }));

      setUsers(usersWithRoles);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Erreur de recherche: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, search: false }));
    }
  };

  const viewUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      setSelectedUser(data);
      setShowProfileDialog(true);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger le profil: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const promoteUser = async (userId: string, role: 'eleveur' | 'admin') => {
    try {
      // Récupérer l'email de l'utilisateur depuis les profils
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', userId)
        .single();

      if (profileError) throw profileError;

      // Récupérer l'email depuis auth.users via une fonction
      const { data: authData, error: authError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', userId)
        .single();

      if (authError) throw authError;

      // Pour le moment, on utilise directement l'insertion dans user_roles
      const { error } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: role });

      if (error && !error.message.includes('duplicate')) throw error;

      toast({
        title: 'Succès',
        description: `Utilisateur promu ${role} avec succès`
      });

      await fetchUsers(); // Actualiser la liste
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Erreur lors de la promotion: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const suspendUser = async () => {
    if (!userToSuspend || !suspendReason.trim()) return;

    try {
      const { data, error } = await supabase.rpc('suspend_user', {
        p_user_id: userToSuspend.user_id,
        p_reason: suspendReason,
        p_duration_hours: parseInt(suspendDuration)
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: 'Succès',
          description: response.message || 'Utilisateur suspendu avec succès'
        });

        await fetchUsers(); // Actualiser la liste
        setShowSuspendDialog(false);
        setSuspendReason('');
        setSuspendDuration('24');
        setUserToSuspend(null);
      } else {
        toast({
          title: 'Erreur',
          description: response.error || 'Une erreur est survenue',
          variant: 'destructive'
        });
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Erreur lors de la suspension: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const liftSuspension = async (userId: string) => {
    try {
      const { data, error } = await supabase.rpc('lift_suspension', {
        p_user_id: userId,
        p_lift_reason: 'Levée manuelle par administrateur'
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: 'Succès',
          description: response.message || 'Suspension levée avec succès'
        });

        await fetchUsers(); // Actualiser la liste
      } else {
        toast({
          title: 'Erreur',
          description: response.error || 'Une erreur est survenue',
          variant: 'destructive'
        });
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Erreur lors de la levée de suspension: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const banUser = async () => {
    if (!userToBan || !banReason.trim()) return;

    try {
      // Pour l'instant, on simule le bannissement (il faudrait une table user_bans)
      toast({
        title: 'Fonctionnalité en développement',
        description: 'Le système de bannissement sera disponible prochainement',
        variant: 'default'
      });

      setShowBanDialog(false);
      setBanReason('');
      setUserToBan(null);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Erreur lors du bannissement: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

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
              placeholder="Rechercher par nom d'utilisateur..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchUsers()}
            />
            <Button 
              variant="outline" 
              onClick={searchUsers}
              disabled={loading.search}
            >
              <Search className={`w-4 h-4 mr-2 ${loading.search ? 'animate-spin' : ''}`} />
              {loading.search ? 'Recherche...' : 'Rechercher'}
            </Button>
            <Button 
              variant="outline" 
              onClick={fetchUsers}
              disabled={loading.users}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading.users ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
          </div>

          {/* Tableau des utilisateurs */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Utilisateurs du Système</CardTitle>
              <CardDescription>
                {users.length} utilisateur(s) trouvé(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading.users ? (
                <div className="text-center py-8">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                  <p>Chargement des utilisateurs...</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Utilisateur</TableHead>
                      <TableHead>Rôles</TableHead>
                      <TableHead>Inscription</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.user_id}>
                        <TableCell>
                          <div className="font-medium">{user.full_name}</div>
                          <div className="text-sm text-muted-foreground">@{user.username}</div>
                          {user.is_suspended && (
                            <div className="text-xs text-red-600 font-medium mt-1">
                              ⏱️ Suspendu jusqu'au {new Date(user.suspension_until!).toLocaleString('fr-FR')}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {user.roles.length > 0 ? user.roles.map((role) => (
                              <Badge 
                                key={role} 
                                variant={role === 'admin' ? 'destructive' : role === 'eleveur' ? 'default' : 'secondary'}
                              >
                                {role}
                              </Badge>
                            )) : (
                              <Badge variant="secondary">acheteur</Badge>
                            )}
                            {user.is_suspended && (
                              <Badge variant="destructive">
                                <Clock className="w-3 h-3 mr-1" />
                                Suspendu
                              </Badge>
                            )}
                          </div>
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
                              <DropdownMenuItem onClick={() => viewUserProfile(user.user_id)}>
                                <Eye className="h-4 w-4 mr-2" />
                                Voir profil
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {!user.roles.includes('eleveur') && (
                                <DropdownMenuItem onClick={() => promoteUser(user.user_id, 'eleveur')}>
                                  <UserPlus className="h-4 w-4 mr-2" />
                                  Promouvoir éleveur
                                </DropdownMenuItem>
                              )}
                              {!user.roles.includes('admin') && (
                                <DropdownMenuItem onClick={() => promoteUser(user.user_id, 'admin')}>
                                  <Shield className="h-4 w-4 mr-2" />
                                  Promouvoir admin
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              {user.is_suspended ? (
                                <DropdownMenuItem 
                                  className="text-green-600"
                                  onClick={() => liftSuspension(user.user_id)}
                                >
                                  <UserCheck className="h-4 w-4 mr-2" />
                                  Lever la suspension
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem 
                                  className="text-orange-600"
                                  onClick={() => {
                                    setUserToSuspend(user);
                                    setShowSuspendDialog(true);
                                  }}
                                >
                                  <UserX className="h-4 w-4 mr-2" />
                                  Suspendre temporairement
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => {
                                  setUserToBan(user);
                                  setShowBanDialog(true);
                                }}
                              >
                                <Ban className="h-4 w-4 mr-2" />
                                Bannir définitivement
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {!loading.users && users.length === 0 && (
                <div className="text-center py-8">
                  <UserCheck className="w-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">Aucun utilisateur trouvé</p>
                  <p className="text-sm text-muted-foreground">
                    {searchEmail ? 'Essayez avec un autre terme de recherche' : 'Les utilisateurs apparaîtront ici'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dialog profil utilisateur */}
        <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Profil Utilisateur</DialogTitle>
              <DialogDescription>
                Informations détaillées sur l'utilisateur sélectionné
              </DialogDescription>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="font-semibold">Nom complet</Label>
                    <p>{selectedUser.full_name}</p>
                  </div>
                  <div>
                    <Label className="font-semibold">Nom d'utilisateur</Label>
                    <p>@{selectedUser.username}</p>
                  </div>
                  <div>
                    <Label className="font-semibold">Ville</Label>
                    <p>{selectedUser.city || 'Non renseignée'}</p>
                  </div>
                  <div>
                    <Label className="font-semibold">Téléphone WhatsApp</Label>
                    <p>{selectedUser.whatsapp_phone || 'Non renseigné'}</p>
                  </div>
                  <div>
                    <Label className="font-semibold">Date d'inscription</Label>
                    <p>{new Date(selectedUser.created_at).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <div>
                    <Label className="font-semibold">ID Utilisateur</Label>
                    <p className="font-mono text-xs bg-gray-100 p-1 rounded">{selectedUser.user_id}</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Dialog suspension utilisateur */}
        <Dialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Suspendre temporairement l'utilisateur</DialogTitle>
              <DialogDescription>
                Cette action suspendra l'accès de l'utilisateur pour une durée déterminée
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {userToSuspend && (
                <div>
                  <Label className="font-semibold">Utilisateur à suspendre</Label>
                  <p>{userToSuspend.full_name} (@{userToSuspend.username})</p>
                </div>
              )}
              <div>
                <Label htmlFor="suspend-reason">Raison de la suspension *</Label>
                <Textarea
                  id="suspend-reason"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Expliquez la raison de la suspension..."
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="suspend-duration">Durée de la suspension</Label>
                <Select value={suspendDuration} onValueChange={setSuspendDuration}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 heure</SelectItem>
                    <SelectItem value="6">6 heures</SelectItem>
                    <SelectItem value="24">24 heures (1 jour)</SelectItem>
                    <SelectItem value="72">72 heures (3 jours)</SelectItem>
                    <SelectItem value="168">1 semaine</SelectItem>
                    <SelectItem value="720">1 mois (30 jours)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowSuspendDialog(false)}>
                  Annuler
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={suspendUser}
                  disabled={!suspendReason.trim()}
                >
                  Confirmer la suspension
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog bannissement */}
        <Dialog open={showBanDialog} onOpenChange={setShowBanDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bannir l'utilisateur</DialogTitle>
              <DialogDescription>
                Cette action suspendra l'accès de l'utilisateur à la plateforme
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {userToBan && (
                <div>
                  <Label className="font-semibold">Utilisateur à bannir</Label>
                  <p>{userToBan.full_name} (@{userToBan.username})</p>
                </div>
              )}
              <div>
                <Label htmlFor="ban-reason">Raison du bannissement *</Label>
                <Textarea
                  id="ban-reason"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Expliquez la raison du bannissement..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowBanDialog(false)}>
                  Annuler
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={banUser}
                  disabled={!banReason.trim()}
                >
                  Confirmer le bannissement
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};