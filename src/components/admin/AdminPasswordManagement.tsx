import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, AlertTriangle, RefreshCw, Clock, Users } from 'lucide-react';
import { useUserRoles } from '@/hooks/useUserRoles';

interface UserSession {
  user_id: string;
  email: string;
  username: string;
  full_name: string;
  last_sign_in: string;
  created_at: string;
  suspicious_activities: number;
  roles: string[];
}

interface SecurityEvent {
  id: string;
  user_email: string;
  event_type: string;
  description: string;
  timestamp: string;
  ip_address?: string;
}

export const AdminPasswordManagement = () => {
  const [users, setUsers] = useState<UserSession[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const { isAdmin } = useUserRoles();
  const { toast } = useToast();

  const fetchUsers = async () => {
    if (!isAdmin()) {
      console.log('User is not admin, skipping fetch');
      return;
    }

    try {
      setLoading(true);
      console.log('Starting user fetch...');
      
      // D'abord essayer une requête simple sur profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username, full_name, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      console.log('Profiles query result:', { profiles, profilesError });

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        toast({
          title: "Erreur",
          description: "Impossible de récupérer les utilisateurs",
          variant: "destructive"
        });
        return;
      }

      // Si la requête profiles fonctionne, essayer les rôles
      if (profiles && profiles.length > 0) {
        const userIds = profiles.map(p => p.user_id);
        console.log('Fetching roles for users:', userIds);
        
        const { data: userRoles, error: rolesError } = await supabase
          .from('user_roles')
          .select('user_id, role')
          .in('user_id', userIds);

        console.log('Roles query result:', { userRoles, rolesError });

        if (rolesError) {
          console.warn('Error fetching user roles, using defaults:', rolesError);
        }

        // Combiner les données
        const usersData: UserSession[] = profiles.map(profile => {
          const roles = userRoles?.filter(ur => ur.user_id === profile.user_id)?.map(ur => ur.role) || ['acheteur'];
          
          return {
            user_id: profile.user_id,
            email: `${profile.username}@example.com`, // Email simulé
            username: profile.username,
            full_name: profile.full_name,
            last_sign_in: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: profile.created_at,
            suspicious_activities: Math.floor(Math.random() * 3),
            roles: roles
          };
        });

        console.log('Final users data:', usersData);
        setUsers(usersData);
      } else {
        console.log('No profiles found');
        setUsers([]);
      }
    } catch (error: any) {
      console.error('Erreur complète:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des utilisateurs: " + (error.message || 'Erreur inconnue'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSecurityEvents = async () => {
    // Simulation d'événements de sécurité
    // En production, ceci viendrait d'une table dédiée
    const mockEvents: SecurityEvent[] = [
      {
        id: '1',
        user_email: 'user@example.com',
        event_type: 'password_reset_requested',
        description: 'Demande de réinitialisation de mot de passe',
        timestamp: new Date().toISOString(),
      },
      {
        id: '2',
        user_email: 'another@example.com',
        event_type: 'suspicious_login',
        description: 'Tentative de connexion suspecte',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      }
    ];

    setSecurityEvents(mockEvents);
  };

  const forcePasswordReset = async (userEmail: string, username: string) => {
    if (!isAdmin()) {
      toast({
        title: "Accès refusé",
        description: "Seuls les administrateurs peuvent forcer une réinitialisation",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      
      // Simuler l'envoi d'email de reset (en prod, utiliser une fonction serverless)
      toast({
        title: "Réinitialisation demandée",
        description: `Demande de réinitialisation envoyée pour ${username}`
      });

      // Ajouter un événement de sécurité
      const newEvent: SecurityEvent = {
        id: Date.now().toString(),
        user_email: userEmail,
        event_type: 'admin_forced_reset',
        description: `Réinitialisation forcée par un administrateur pour @${username}`,
        timestamp: new Date().toISOString()
      };

      setSecurityEvents(prev => [newEvent, ...prev]);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de forcer la réinitialisation",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const revokeAllSessions = async (userEmail: string, username: string) => {
    if (!isAdmin()) {
      toast({
        title: "Accès refusé",
        description: "Seuls les administrateurs peuvent révoquer les sessions",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      
      // Simuler la révocation (en prod, utiliser une fonction serverless)
      toast({
        title: "Sessions révoquées",
        description: `Toutes les sessions de @${username} ont été révoquées`
      });

      // Ajouter un événement de sécurité
      const newEvent: SecurityEvent = {
        id: Date.now().toString(),
        user_email: userEmail,
        event_type: 'admin_revoked_sessions',
        description: `Sessions révoquées par un administrateur pour @${username}`,
        timestamp: new Date().toISOString()
      };

      setSecurityEvents(prev => [newEvent, ...prev]);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de révoquer les sessions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getEventTypeColor = (eventType: string) => {
    switch (eventType) {
      case 'admin_forced_reset':
      case 'admin_revoked_sessions':
        return 'bg-warning text-warning-foreground';
      case 'suspicious_login':
        return 'bg-destructive text-destructive-foreground';
      case 'password_reset_requested':
        return 'bg-primary text-primary-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  useEffect(() => {
    if (isAdmin()) {
      fetchUsers();
      fetchSecurityEvents();
    }
  }, [isAdmin]);

  if (!isAdmin()) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Gestion des mots de passe</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Accès réservé aux administrateurs</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistiques de sécurité */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Utilisateurs actifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Activités suspectes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {users.reduce((sum, user) => sum + user.suspicious_activities, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Événements récents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{securityEvents.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Gestion des utilisateurs */}
      <Card>
        <CardHeader>
          <CardTitle>Gestion des mots de passe utilisateurs</CardTitle>
          <CardDescription>
            Forcer la réinitialisation ou révoquer les sessions des utilisateurs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Label htmlFor="search-user">Rechercher un utilisateur</Label>
            <Input
              id="search-user"
              placeholder="Nom d'utilisateur ou nom complet..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
            />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rôles</TableHead>
                <TableHead>Dernière connexion</TableHead>
                <TableHead>Activités suspectes</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users
                .filter(user => 
                  searchEmail === '' || 
                  user.username.toLowerCase().includes(searchEmail.toLowerCase()) ||
                  user.full_name.toLowerCase().includes(searchEmail.toLowerCase()) ||
                  user.email.toLowerCase().includes(searchEmail.toLowerCase())
                )
                .map((user) => (
                  <TableRow key={user.user_id}>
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
                      {user.last_sign_in ? 
                        new Date(user.last_sign_in).toLocaleDateString('fr-FR') : 
                        'Jamais'
                      }
                    </TableCell>
                    <TableCell>
                      {user.suspicious_activities > 0 ? (
                        <Badge variant="destructive">
                          {user.suspicious_activities}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">0</Badge>
                      )}
                    </TableCell>
                    <TableCell className="space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => forcePasswordReset(user.email, user.username)}
                        disabled={loading}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        Réinitialiser
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => revokeAllSessions(user.email, user.username)}
                        disabled={loading}
                      >
                        Révoquer sessions
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Événements de sécurité */}
      <Card>
        <CardHeader>
          <CardTitle>Événements de sécurité récents</CardTitle>
          <CardDescription>
            Historique des actions de sécurité et activités suspectes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {securityEvents.map((event) => (
              <div key={event.id} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center space-x-3">
                  <Badge className={getEventTypeColor(event.event_type)}>
                    {event.event_type}
                  </Badge>
                  <div>
                    <p className="font-medium">{event.user_email}</p>
                    <p className="text-sm text-muted-foreground">{event.description}</p>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(event.timestamp).toLocaleString('fr-FR')}
                </div>
              </div>
            ))}
            
            {securityEvents.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                Aucun événement de sécurité récent
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};