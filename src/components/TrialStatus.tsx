import { useBilling } from '@/hooks/useBilling';
import { useUserRoles } from '@/hooks/useUserRoles';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const TrialStatus = () => {
  const { isOnTrialPlan, getTrialDaysRemaining, isTrialExpired } = useBilling();
  const { isBreeder } = useUserRoles();
  
  // Only show for breeders
  if (!isBreeder()) return null;
  
  const daysRemaining = getTrialDaysRemaining();
  const expired = isTrialExpired();
  const onTrial = isOnTrialPlan();
  
  // Don't show if not on trial plan
  if (!onTrial) return null;

  return (
    <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {expired ? (
              <AlertTriangle className="h-5 w-5 text-destructive" />
            ) : (
              <Clock className="h-5 w-5 text-primary" />
            )}
            <CardTitle className="text-lg">
              {expired ? 'Période d\'essai expirée' : 'Période d\'essai active'}
            </CardTitle>
          </div>
          <Badge variant={expired ? 'destructive' : 'secondary'}>
            {expired ? 'Expirée' : 'Essai gratuit'}
          </Badge>
        </div>
        <CardDescription>
          {expired 
            ? 'Votre période d\'essai de 6 mois est terminée'
            : `Il vous reste ${daysRemaining || 0} jour${(daysRemaining || 0) > 1 ? 's' : ''} d'essai gratuit`
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        {expired ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pour continuer à utiliser toutes les fonctionnalités d'Easy-Volaille, 
              veuillez souscrire à un plan payant.
            </p>
            <Button className="w-full" size="sm">
              <Crown className="mr-2 h-4 w-4" />
              Choisir un plan payant
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-sm text-muted-foreground">
              <p className="mb-2">Fonctionnalités incluses dans votre essai :</p>
              <ul className="space-y-1 ml-4">
                <li>• Jusqu'à 50 annonces</li>
                <li>• Jusqu'à 200 commandes/mois</li>
                <li>• Support communautaire</li>
                <li>• Accès aux fonctionnalités de base</li>
              </ul>
            </div>
            {(daysRemaining || 0) <= 7 && (
              <Button variant="outline" size="sm" className="w-full">
                <Crown className="mr-2 h-4 w-4" />
                Voir les plans payants
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};