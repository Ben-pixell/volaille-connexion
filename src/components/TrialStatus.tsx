import { useBilling } from '@/hooks/useBilling';
import { useUserRoles } from '@/hooks/useUserRoles';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const TrialStatus = () => {
  const { isOnTrialPlan, getTrialDaysRemaining, isTrialExpired, isWithinGracePeriod, getGraceDaysRemaining } = useBilling();
  const { isBreeder } = useUserRoles();
  
  // Only show for breeders
  if (!isBreeder()) return null;
  
  const daysRemaining = getTrialDaysRemaining();
  const expired = isTrialExpired();
  const onTrial = isOnTrialPlan();
  const gracePeriod = isWithinGracePeriod();
  const graceDays = getGraceDaysRemaining();
  
  // Don't show if not on trial plan
  if (!onTrial) return null;

  return (
    <Card className={`border-primary/20 ${
      gracePeriod ? 'bg-gradient-to-r from-orange-50 to-red-50 border-orange-300' :
      expired ? 'bg-gradient-to-r from-red-50 to-red-100 border-red-300' :
      'bg-gradient-to-r from-primary/5 to-secondary/5'
    }`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {gracePeriod ? (
              <AlertTriangle className="h-5 w-5 text-orange-600" />
            ) : expired ? (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            ) : (
              <Clock className="h-5 w-5 text-primary" />
            )}
            <CardTitle className="text-lg">
              {gracePeriod ? 'Période de grâce active' :
               expired ? 'Période d\'essai expirée' : 
               'Période d\'essai active'}
            </CardTitle>
          </div>
          <Badge variant={gracePeriod ? 'destructive' : expired ? 'destructive' : 'secondary'}>
            {gracePeriod ? `${graceDays} jour(s) de grâce` :
             expired ? 'Expirée' : 
             'Essai gratuit'}
          </Badge>
        </div>
        <CardDescription>
          {gracePeriod 
            ? `Période de grâce : ${graceDays} jour${graceDays > 1 ? 's' : ''} restant${graceDays > 1 ? 's' : ''} avec fonctionnalités limitées`
            : expired 
              ? 'Votre période d\'essai de 3 mois est terminée'
              : `Il vous reste ${daysRemaining || 0} jour${(daysRemaining || 0) > 1 ? 's' : ''} d'essai gratuit`
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        {gracePeriod ? (
          <div className="space-y-3">
            <div className="p-3 bg-orange-100 border border-orange-200 rounded-lg">
              <p className="text-sm font-medium text-orange-800 mb-1">
                ⚠️ Fonctionnalités limitées pendant la grâce
              </p>
              <p className="text-xs text-orange-700">
                Vous pouvez encore créer des annonces mais avec des restrictions. 
                Souscrivez rapidement pour retrouver l'accès complet.
              </p>
            </div>
            <Button className="w-full bg-orange-600 hover:bg-orange-700" size="sm">
              <Crown className="mr-2 h-4 w-4" />
              Souscrire maintenant (urgent)
            </Button>
          </div>
        ) : expired ? (
          <div className="space-y-3">
            <div className="p-3 bg-red-100 border border-red-200 rounded-lg">
              <p className="text-sm font-medium text-red-800 mb-1">
                ❌ Accès suspendu
              </p>
              <p className="text-xs text-red-700">
                Vous ne pouvez plus créer d'annonces ou de commandes. 
                Souscrivez à un plan payant pour retrouver l'accès.
              </p>
            </div>
            <Button className="w-full bg-red-600 hover:bg-red-700" size="sm">
              <Crown className="mr-2 h-4 w-4" />
              Choisir un plan payant
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-sm text-muted-foreground">
              <p className="mb-2">Fonctionnalités incluses dans votre essai :</p>
              <ul className="space-y-1 ml-4">
                <li>• Jusqu'à 10 annonces</li>
                <li>• Jusqu'à 10 commandes/mois</li>
                <li>• Support communautaire</li>
                <li>• Accès aux fonctionnalités de base</li>
                <li className="text-green-600 font-medium">• 7 jours de grâce après expiration</li>
              </ul>
            </div>
            {(daysRemaining || 0) <= 7 && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-3">
                <p className="text-sm font-medium text-yellow-800 mb-1">
                  ⏰ Bientôt la fin de l'essai
                </p>
                <p className="text-xs text-yellow-700">
                  Préparez votre transition vers un plan payant pour éviter l'interruption.
                </p>
              </div>
            )}
            {(daysRemaining || 0) <= 7 && (
              <Button variant="outline" size="sm" className="w-full border-yellow-300 text-yellow-700 hover:bg-yellow-50">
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