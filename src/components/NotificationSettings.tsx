import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  Bell, 
  BellOff, 
  Smartphone, 
  CheckCircle, 
  XCircle,
  AlertTriangle
} from "lucide-react";
import { useNotificationPush } from "@/hooks/useNotificationPush";

export const NotificationSettings = () => {
  const {
    isSupported,
    permission,
    subscription,
    isRegistering,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
  } = useNotificationPush();

  const handleToggleNotifications = async () => {
    if (subscription) {
      await unsubscribeFromPush();
    } else {
      if (permission !== 'granted') {
        const granted = await requestPermission();
        if (!granted) return;
      }
      await subscribeToPush();
    }
  };

  const getStatusBadge = () => {
    if (!isSupported) {
      return <Badge variant="destructive">Non supporté</Badge>;
    }
    
    if (permission === 'denied') {
      return <Badge variant="destructive">Bloquées</Badge>;
    }
    
    if (subscription) {
      return <Badge variant="default">Activées</Badge>;
    }
    
    return <Badge variant="secondary">Désactivées</Badge>;
  };

  const getStatusIcon = () => {
    if (!isSupported || permission === 'denied') {
      return <XCircle className="h-5 w-5 text-red-500" />;
    }
    
    if (subscription) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
    
    return <BellOff className="h-5 w-5 text-gray-500" />;
  };

  const getStatusMessage = () => {
    if (!isSupported) {
      return "Votre navigateur ne supporte pas les notifications push";
    }
    
    if (permission === 'denied') {
      return "Notifications bloquées - Activez-les dans les paramètres de votre navigateur";
    }
    
    if (subscription) {
      return "Vous recevez les notifications pour les nouveaux messages";
    }
    
    return "Activez les notifications pour être alerté des nouveaux messages";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          <span>Notifications Push</span>
          {getStatusBadge()}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          {getStatusIcon()}
          <div className="flex-1 space-y-2">
            <p className="text-sm font-medium">État des notifications</p>
            <p className="text-sm text-muted-foreground">
              {getStatusMessage()}
            </p>
          </div>
        </div>

        {isSupported && permission !== 'denied' && (
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Smartphone className="h-4 w-4" />
              <div>
                <p className="text-sm font-medium">Notifications de messagerie</p>
                <p className="text-xs text-muted-foreground">
                  Recevoir des notifications pour les nouveaux messages
                </p>
              </div>
            </div>
            <Switch
              checked={!!subscription}
              onCheckedChange={handleToggleNotifications}
              disabled={isRegistering}
            />
          </div>
        )}

        {!isSupported && (
          <div className="flex items-center gap-2 p-3 bg-orange-50 text-orange-700 rounded-lg">
            <AlertTriangle className="h-4 w-4" />
            <p className="text-sm">
              Les notifications push ne sont pas disponibles sur ce navigateur
            </p>
          </div>
        )}

        {permission === 'denied' && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Pour activer les notifications :
            </p>
            <ol className="text-sm text-muted-foreground list-decimal list-inside space-y-1">
              <li>Cliquez sur l'icône de cadenas ou d'information dans la barre d'adresse</li>
              <li>Autorisez les notifications pour ce site</li>
              <li>Rechargez la page</li>
            </ol>
          </div>
        )}

        {isSupported && !subscription && permission === 'granted' && (
          <Button
            onClick={subscribeToPush}
            disabled={isRegistering}
            className="w-full"
          >
            {isRegistering ? (
              <>Activation en cours...</>
            ) : (
              <>
                <Bell className="h-4 w-4 mr-2" />
                Activer les notifications
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};