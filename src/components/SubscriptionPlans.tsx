import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Zap, Crown, Building, CheckCircle } from "lucide-react";
import { usePaystack, type SubscriptionPlan } from "@/hooks/usePaystack";
import { useBilling } from "@/hooks/useBilling";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const SubscriptionPlans = ({ organizationId }: { organizationId?: string }) => {
  const { user } = useAuth();
  const { 
    subscriptionPlans, 
    loading, 
    fetchPlans, 
    initializeSubscriptionPayment 
  } = usePaystack();
  const { subscription, hasActiveSubscription, canHaveTrialPlan, isTrialExpired } = useBilling();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [canUseTrial, setCanUseTrial] = useState<boolean>(true);

  useEffect(() => {
    fetchPlans();
  }, []);

  useEffect(() => {
    const checkTrialEligibility = async () => {
      const eligible = await canHaveTrialPlan();
      setCanUseTrial(eligible);
    };
    
    if (user) {
      checkTrialEligibility();
    }
  }, [user, canHaveTrialPlan]);

  const getPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'standard':
        return <Zap className="h-6 w-6" />;
      case 'premium':
        return <Crown className="h-6 w-6" />;
      case 'enterprise':
        return <Building className="h-6 w-6" />;
      default:
        return <Check className="h-6 w-6" />;
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'standard':
        return 'border-blue-500 bg-blue-50';
      case 'premium':
        return 'border-purple-500 bg-purple-50';
      case 'enterprise':
        return 'border-orange-500 bg-orange-50';
      default:
        return 'border-gray-300 bg-gray-50';
    }
  };

  const getCurrentPlan = () => {
    if (!hasActiveSubscription()) return null;
    
    // Handle trial plan separately
    if (subscription?.plan === 'trial_breeder') {
      return {
        id: 'trial',
        name: 'Période d\'essai (3 mois)',
        description: 'Plan d\'essai gratuit pour éleveurs',
        price: 0,
        currency: 'XOF',
        interval_type: 'monthly',
        max_listings: 10,
        max_orders: 10,
        features: {},
        active: true,
        priority_support: false,
        paystack_plan_code: null,
        created_at: '',
        updated_at: ''
      } as SubscriptionPlan;
    }
    
    return subscriptionPlans.find(plan => plan.name === subscription?.plan);
  };

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!user) {
      toast.error('Vous devez être connecté pour souscrire');
      return;
    }

    if (plan.price === 0) {
      toast.info('Le plan gratuit est déjà actif');
      return;
    }

    setSelectedPlan(plan.id);
    
    try {
      await initializeSubscriptionPayment(plan.id, organizationId);
      toast.success('Redirection vers Paystack...');
    } catch (error) {
      toast.error('Erreur lors de l\'initialisation du paiement');
    } finally {
      setSelectedPlan(null);
    }
  };

  const formatFeatures = (features: any) => {
    if (!features) return [];
    
    const featureLabels: { [key: string]: string } = {
      chat_ai: 'Assistant IA volaille',
      analytics: 'Analyses et statistiques',
      email_support: 'Support par email',
      priority_support: 'Support prioritaire',
      advanced_features: 'Fonctionnalités avancées',
      custom_branding: 'Marque personnalisée',
      basic_support: 'Support de base'
    };

    return Object.keys(features)
      .filter(key => features[key])
      .map(key => featureLabels[key] || key);
  };

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-4">
              <div className="h-6 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-8 bg-muted rounded"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="h-4 bg-muted rounded w-full"></div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const currentPlan = getCurrentPlan();

  return (
    <div className="space-y-8">
      {currentPlan && (
        <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800">
            🎉 Vous êtes actuellement sur le plan <strong>{currentPlan.name}</strong>
          </p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {subscriptionPlans.map((plan) => {
          const isCurrentPlan = currentPlan?.id === plan.id;
          const features = formatFeatures(plan.features);
          const isTrialPlan = plan.price === 0 && plan.name.toLowerCase().includes('gratuit');
          const isTrialDisabled = isTrialPlan && !canUseTrial;
          
          // Check if user has a paid plan active and this is the free plan
          const hasPaidPlanActive = subscription && 
            ['Standard', 'Premium', 'Enterprise'].includes(subscription.plan) && 
            subscription.status === 'active';
          const isFreeDisabled = isTrialPlan && hasPaidPlanActive;
          
          // Check if trial period is expired
          const isTrialExpiredDisabled = isTrialPlan && isTrialExpired();
          
          const isDisabled = isTrialDisabled || isFreeDisabled || isTrialExpiredDisabled;

          return (
            <Card 
              key={plan.id} 
              className={`
                relative transition-all duration-300 hover:scale-105 hover:shadow-lg
                ${isCurrentPlan ? getPlanColor(plan.name) + ' ring-2 ring-offset-2 ring-current' : ''}
                ${isDisabled ? 'opacity-50 grayscale pointer-events-none' : ''}
              `}
            >
              {isCurrentPlan && (
                <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-green-600 hover:bg-green-700 flex items-center gap-1 px-3 py-1">
                  <CheckCircle className="h-3 w-3" />
                  Plan actuel
                </Badge>
              )}
              
              {isTrialDisabled && !isFreeDisabled && !isTrialExpiredDisabled && (
                <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gray-500 flex items-center gap-1 px-3 py-1">
                  Déjà utilisé
                </Badge>
              )}
              
              {isFreeDisabled && (
                <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gray-500 flex items-center gap-1 px-3 py-1">
                  Non disponible avec plan payant
                </Badge>
              )}
              
              {isTrialExpiredDisabled && !isFreeDisabled && !isTrialDisabled && (
                <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gray-500 flex items-center gap-1 px-3 py-1">
                  Période d'essai expirée
                </Badge>
              )}

              <CardHeader className="pb-4 text-center">
                <div className="flex justify-center mb-3">
                  <div className={`
                    p-3 rounded-full 
                    ${plan.name.toLowerCase() === 'standard' ? 'bg-blue-100 text-blue-600' : ''}
                    ${plan.name.toLowerCase() === 'premium' ? 'bg-purple-100 text-purple-600' : ''}
                    ${plan.name.toLowerCase() === 'enterprise' ? 'bg-orange-100 text-orange-600' : ''}
                    ${plan.name.toLowerCase() === 'gratuit' ? 'bg-gray-100 text-gray-600' : ''}
                  `}>
                    {getPlanIcon(plan.name)}
                  </div>
                </div>
                
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                
                <div className="text-3xl font-bold">
                  {plan.price === 0 ? (
                    <span className="text-green-600">Gratuit</span>
                  ) : (
                    <>
                      <span>{plan.price.toLocaleString()}</span>
                      <span className="text-sm font-normal text-muted-foreground ml-1">
                        {plan.currency}/{plan.interval_type === 'monthly' ? 'mois' : 'an'}
                      </span>
                    </>
                  )}
                </div>
                
                <p className="text-muted-foreground text-sm">
                  {plan.description}
                </p>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <div className="text-sm">
                    <div className="flex justify-between">
                      <span>Annonces max:</span>
                      <span className="font-medium">
                        {plan.max_listings === -1 ? 'Illimitées' : plan.max_listings}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Commandes max:</span>
                      <span className="font-medium">
                        {plan.max_orders === -1 ? 'Illimitées' : plan.max_orders}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button 
                  className="w-full"
                  variant={isCurrentPlan ? "outline" : "default"}
                  disabled={isCurrentPlan || loading || selectedPlan === plan.id || isDisabled}
                  onClick={() => handleSubscribe(plan)}
                >
                  {selectedPlan === plan.id ? 'Redirection...' : 
                   isCurrentPlan ? 'Plan actuel' : 
                   isFreeDisabled ? 'Non disponible' :
                   isTrialExpiredDisabled ? 'Période expirée' :
                   isTrialDisabled ? 'Déjà utilisé' :
                   plan.price === 0 ? 'Plan gratuit' : 'Souscrire'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="text-center text-sm text-muted-foreground">
        <p>
          💳 Paiement sécurisé par Paystack • 
          📱 Mobile Money, Carte bancaire acceptées • 
          🔄 Annulation possible à tout moment
        </p>
      </div>
    </div>
  );
};

export default SubscriptionPlans;