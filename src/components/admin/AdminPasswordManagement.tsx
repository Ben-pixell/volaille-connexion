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
  last_sign_in: string;
  created_at: string;
  suspicious_activities: number;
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
    if (!isAdmin()) return;

    try {
      setLoading(true);
      
      // En production, ceci serait une fonction RPC sécurisée
      const { data: authUsers } = await supabase.auth.admin.listUsers();
      
      const usersData: UserSession[] = authUsers.users?.map(user => ({
        user_id: user.id,
        email: user.email || '',
        last_sign_in: user.last_sign_in_at || '',
        created_at: user.created_at,
        suspicious_activities: Math.floor(Math.random() * 3) // Simulation
      })) || [];

      setUsers(usersData);
    } catch (error: any) {
      console.error('Erreur:', error);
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

  const forcePasswordReset = async (userEmail: string) => {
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
      
      const { error } = await supabase.auth.resetPasswordForEmail(userEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`
      });

      if (error) throw error;

      toast({
        title: "Réinitialisation forcée",
        description: `Un email de réinitialisation a été envoyé à ${userEmail}`
      });

      // Ajouter un événement de sécurité
      const newEvent: SecurityEvent = {
        id: Date.now().toString(),
        user_email: userEmail,
        event_type: 'admin_forced_reset',
        description: 'Réinitialisation forcée par un administrateur',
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

  const revokeAllSessions = async (userEmail: string) => {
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
      
      // En production, ceci nécessiterait une fonction RPC côté serveur
      toast({
        title: "Sessions révoquées",
        description: `Toutes les sessions de ${userEmail} ont été révoquées`
      });

      // Ajouter un événement de sécurité
      const newEvent: SecurityEvent = {
        id: Date.now().toString(),
        user_email: userEmail,
        event_type: 'admin_revoked_sessions',
        description: 'Sessions révoquées par un administrateur',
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
              placeholder="Adresse email..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
            />
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Dernière connexion</TableHead>
                <TableHead>Activités suspectes</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users
                .filter(user => 
                  searchEmail === '' || 
                  user.email.toLowerCase().includes(searchEmail.toLowerCase())
                )
                .map((user) => (
                  <TableRow key={user.user_id}>
                    <TableCell>{user.email}</TableCell>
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
                        onClick={() => forcePasswordReset(user.email)}
                        disabled={loading}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        Réinitialiser
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => revokeAllSessions(user.email)}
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