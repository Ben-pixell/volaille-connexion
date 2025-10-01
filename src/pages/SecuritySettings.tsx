import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Shield, Lock, Eye, Clock, AlertTriangle, LogOut, ArrowLeft } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import { PasswordChangeForm } from '@/components/auth/PasswordChangeForm';
import { useSecuritySession } from '@/hooks/useSecuritySession';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

const SecuritySettings = () => {
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const { sessionInfo, sessionExpiry, suspiciousActivities, forceLogoutAllDevices } = useSecuritySession();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <div className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">
            Vous devez être connecté pour accéder aux paramètres de sécurité
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Bouton de retour */}
        <Button
          variant="ghost"
          onClick={() => navigate('/profile')}
          className="mb-6 flex items-center space-x-2 p-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au profil</span>
        </Button>
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Paramètres de sécurité</h1>
          <p className="text-muted-foreground">
            Gérez la sécurité de votre compte et surveillez les activités suspectes
          </p>
        </div>

        <div className="space-y-6">
          {/* Informations de session */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>Session actuelle</span>
              </CardTitle>
              <CardDescription>
                Informations sur votre session de connexion actuelle
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {sessionInfo && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Connecté depuis</p>
                    <p className="text-sm text-muted-foreground">
                      {sessionInfo.loginTime.toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Dernière activité</p>
                    <p className="text-sm text-muted-foreground">
                      {sessionInfo.lastActivity.toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Expiration de session</p>
                    <p className="text-sm text-muted-foreground">
                      {sessionExpiry?.toLocaleString('fr-FR') || 'Non définie'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Navigateur</p>
                    <p className="text-sm text-muted-foreground">
                      {sessionInfo.userAgent?.split(' ')[0] || 'Inconnu'}
                    </p>
                  </div>
                </div>
              )}
              
              <Separator />
              
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">Déconnecter tous les appareils</p>
                  <p className="text-sm text-muted-foreground">
                    Fermez toutes les sessions actives sur tous vos appareils
                  </p>
                </div>
                <Button 
                  variant="destructive" 
                  onClick={forceLogoutAllDevices}
                  className="flex items-center space-x-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Déconnecter tout</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Gestion du mot de passe */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Lock className="w-5 h-5" />
                <span>Mot de passe</span>
              </CardTitle>
              <CardDescription>
                Modifiez votre mot de passe pour renforcer la sécurité
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">Changer le mot de passe</p>
                  <p className="text-sm text-muted-foreground">
                    Dernière modification: Inconnue
                  </p>
                </div>
                <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                  <DialogTrigger asChild>
                    <Button variant="outline">Modifier</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Changer le mot de passe</DialogTitle>
                    </DialogHeader>
                    <PasswordChangeForm 
                      onSuccess={() => {
                        setShowPasswordChange(false);
                        toast({
                          title: "Mot de passe modifié",
                          description: "Votre mot de passe a été mis à jour avec succès"
                        });
                      }}
                      onCancel={() => setShowPasswordChange(false)}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Activités suspectes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5" />
                <span>Activités suspectes</span>
                {suspiciousActivities.length > 0 && (
                  <Badge variant="destructive">{suspiciousActivities.length}</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Surveillez les tentatives d'accès non autorisées à votre compte
              </CardDescription>
            </CardHeader>
            <CardContent>
              {suspiciousActivities.length > 0 ? (
                <div className="space-y-3">
                  {suspiciousActivities.map((activity, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5">
                      <div>
                        <p className="font-medium text-destructive">
                          {activity.type === 'multiple_devices' ? 'Connexions multiples' :
                           activity.type === 'unusual_location' ? 'Localisation inhabituelle' :
                           'Tentatives d\'accès échouées'}
                        </p>
                        <p className="text-sm text-muted-foreground">{activity.details}</p>
                        <p className="text-xs text-muted-foreground">
                          {activity.timestamp.toLocaleString('fr-FR')}
                        </p>
                      </div>
                      <Button size="sm" variant="outline">
                        Examiner
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Shield className="w-12 h-12 mx-auto text-success mb-4" />
                  <p className="font-medium text-success">Aucune activité suspecte détectée</p>
                  <p className="text-sm text-muted-foreground">
                    Votre compte semble sécurisé
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recommandations de sécurité */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Eye className="w-5 h-5" />
                <span>Recommandations de sécurité</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Mot de passe fort</p>
                    <p className="text-sm text-muted-foreground">
                      Utilisez un mot de passe complexe et unique
                    </p>
                  </div>
                  <Badge variant="secondary">✓ Configuré</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Sessions sécurisées</p>
                    <p className="text-sm text-muted-foreground">
                      Déconnexion automatique après inactivité
                    </p>
                  </div>
                  <Badge variant="secondary">✓ Activé</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Surveillance des connexions</p>
                    <p className="text-sm text-muted-foreground">
                      Détection des activités suspectes
                    </p>
                  </div>
                  <Badge variant="secondary">✓ Activé</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettings;