import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, ShoppingCart, TrendingUp, AlertCircle, Crown } from 'lucide-react';
import { useBilling } from '@/hooks/useBilling';
import { useUserRoles } from '@/hooks/useUserRoles';

interface UsageInfo {
  canCreate: boolean;
  currentCount?: number;
  maxAllowed?: number;
  isNearLimit?: boolean;
  isAtLimit?: boolean;
  isUnlimited?: boolean;
  warningMessage?: string;
  suggestedActions?: string[];
  isGracePeriod?: boolean;
}

export const UsageLimitsCard = () => {
  const { canCreateListings, canCreateOrders, currentPlan, formatPlanName } = useBilling();
  const { isBreeder } = useUserRoles();
  const [listingsUsage, setListingsUsage] = useState<UsageInfo>({ canCreate: true });
  const [ordersUsage, setOrdersUsage] = useState<UsageInfo>({ canCreate: true });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsageInfo = async () => {
      setLoading(true);
      try {
        const [listingsInfo, ordersInfo] = await Promise.all([
          canCreateListings(),
          canCreateOrders()
        ]);
        setListingsUsage(listingsInfo);
        setOrdersUsage(ordersInfo);
      } catch (error) {
        console.error('Error fetching usage info:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsageInfo();
  }, [canCreateListings, canCreateOrders]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Utilisation des limites
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="animate-pulse bg-muted h-4 rounded"></div>
            <div className="animate-pulse bg-muted h-4 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const UsageRow = ({ 
    icon: Icon, 
    title, 
    usage, 
    type 
  }: { 
    icon: any, 
    title: string, 
    usage: UsageInfo, 
    type: 'listings' | 'orders' 
  }) => {
    const getProgressVariant = () => {
      if (usage.isAtLimit) return 'destructive';
      if (usage.isNearLimit) return 'warning';
      return 'default';
    };

    const percentage = usage.isUnlimited 
      ? 0 
      : usage.currentCount && usage.maxAllowed 
        ? (usage.currentCount / usage.maxAllowed) * 100 
        : 0;

    const getStatusBadge = () => {
      if (usage.isGracePeriod) {
        return <Badge variant="destructive" className="text-xs">Période de grâce</Badge>;
      }
      if (usage.isAtLimit) {
        return <Badge variant="destructive" className="text-xs">Limite atteinte</Badge>;
      }
      if (usage.isNearLimit) {
        return <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">Bientôt pleine</Badge>;
      }
      if (usage.isUnlimited) {
        return <Badge variant="default" className="text-xs bg-green-100 text-green-800">Illimité</Badge>;
      }
      return <Badge variant="outline" className="text-xs">Disponible</Badge>;
    };

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{title}</span>
          </div>
          {getStatusBadge()}
        </div>
        
        {!usage.isUnlimited && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{usage.currentCount || 0} utilisé(e)s</span>
              <span>{usage.maxAllowed || 0} maximum</span>
            </div>
            <Progress 
              value={percentage} 
              className="h-2" 
              // @ts-ignore - Progress component might not have variant prop in all versions
              variant={getProgressVariant()}
            />
          </div>
        )}

        {usage.warningMessage && (
          <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
            <div className="flex items-start gap-1">
              <AlertCircle className="h-3 w-3 text-yellow-600 mt-0.5 shrink-0" />
              <span className="text-yellow-800">{usage.warningMessage}</span>
            </div>
          </div>
        )}

        {usage.suggestedActions && usage.suggestedActions.length > 0 && (
          <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs">
            <p className="font-medium text-blue-800 mb-1">💡 Suggestions :</p>
            <ul className="text-blue-700 space-y-0.5">
              {usage.suggestedActions.slice(0, 2).map((action, index) => (
                <li key={index} className="flex items-start gap-1">
                  <span className="text-blue-500">•</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Utilisation des limites
          </CardTitle>
          {currentPlan && (
            <Badge variant="outline" className="text-xs">
              Plan {formatPlanName(currentPlan.name)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Annonces - seulement pour les éleveurs */}
        {isBreeder() && (
          <UsageRow 
            icon={Package}
            title="Annonces"
            usage={listingsUsage}
            type="listings"
          />
        )}
        
        {/* Commandes */}
        <UsageRow 
          icon={ShoppingCart}
          title="Commandes (ce mois)"
          usage={ordersUsage}
          type="orders"
        />

        {/* Action buttons */}
        {(listingsUsage.isAtLimit || ordersUsage.isAtLimit || listingsUsage.isNearLimit || ordersUsage.isNearLimit) && (
          <div className="pt-2 border-t">
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full text-primary border-primary/20 hover:bg-primary/5"
              onClick={() => {
                const params = new URLSearchParams(window.location.search);
                params.set('tab', 'billing');
                window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
            >
              <Crown className="mr-2 h-4 w-4" />
              {listingsUsage.isAtLimit || ordersUsage.isAtLimit 
                ? 'Upgrade pour plus de capacité'
                : 'Voir les options d\'upgrade'
              }
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};