import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useNotificationPush = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const { toast } = useToast();

  // Vérifier le support des notifications push
  useEffect(() => {
    const checkSupport = () => {
      const supported = 
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window;
      
      setIsSupported(supported);
      
      if (supported) {
        setPermission(Notification.permission);
      }
    };

    checkSupport();
  }, []);

  // Enregistrer le service worker
  useEffect(() => {
    if (isSupported) {
      registerServiceWorker();
    }
  }, [isSupported]);

  const registerServiceWorker = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);
      
      // Vérifier s'il y a déjà un abonnement
      const existingSubscription = await registration.pushManager.getSubscription();
      if (existingSubscription) {
        setSubscription(existingSubscription);
      }
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!isSupported) {
      toast({
        title: "Non supporté",
        description: "Les notifications push ne sont pas supportées par votre navigateur",
        variant: "destructive",
      });
      return false;
    }

    if (permission === 'granted') {
      return true;
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result === 'granted') {
      toast({
        title: "🔔 Notifications activées",
        description: "Vous recevrez des notifications pour les nouveaux messages",
      });
      return true;
    } else if (result === 'denied') {
      toast({
        title: "Notifications refusées",
        description: "Vous pouvez les activer dans les paramètres de votre navigateur",
        variant: "destructive",
      });
    }

    return false;
  };

  const subscribeToPush = async (): Promise<PushSubscription | null> => {
    if (!isSupported || permission !== 'granted') {
      return null;
    }

    setIsRegistering(true);

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // Clé publique VAPID (générée automatiquement côté serveur)
      const vapidKey = await getVapidKey();
      
      const newSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKey
      });

      setSubscription(newSubscription);

      // Enregistrer l'abonnement côté serveur
      await saveSubscription(newSubscription);

      toast({
        title: "✅ Abonnement réussi",
        description: "Vous recevrez maintenant les notifications push",
      });

      return newSubscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      toast({
        title: "Erreur d'abonnement",
        description: "Impossible de s'abonner aux notifications push",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsRegistering(false);
    }
  };

  const unsubscribeFromPush = async (): Promise<boolean> => {
    if (!subscription) {
      return false;
    }

    try {
      const success = await subscription.unsubscribe();
      
      if (success) {
        // Supprimer l'abonnement côté serveur
        await removeSubscription(subscription);
        setSubscription(null);
        
        toast({
          title: "Désabonnement réussi",
          description: "Vous ne recevrez plus de notifications push",
        });
      }

      return success;
    } catch (error) {
      console.error('Push unsubscription failed:', error);
      toast({
        title: "Erreur de désabonnement",
        description: "Impossible de se désabonner des notifications",
        variant: "destructive",
      });
      return false;
    }
  };

  // Récupérer la clé VAPID du serveur
  const getVapidKey = async (): Promise<Uint8Array> => {
    const { data, error } = await supabase.functions.invoke('get-vapid-key');
    
    if (error) throw error;
    
    // Convertir la clé base64 en Uint8Array
    const base64 = data.publicKey;
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return bytes;
  };

  // Enregistrer l'abonnement push
  const saveSubscription = async (sub: PushSubscription) => {
    const { error } = await supabase.functions.invoke('save-push-subscription', {
      body: {
        subscription: {
          endpoint: sub.endpoint,
          keys: {
            p256dh: arrayBufferToBase64(sub.getKey('p256dh')!),
            auth: arrayBufferToBase64(sub.getKey('auth')!)
          }
        }
      }
    });

    if (error) {
      console.error('Error saving subscription:', error);
      throw error;
    }
  };

  // Supprimer l'abonnement push
  const removeSubscription = async (sub: PushSubscription) => {
    const { error } = await supabase.functions.invoke('remove-push-subscription', {
      body: { endpoint: sub.endpoint }
    });

    if (error) {
      console.error('Error removing subscription:', error);
    }
  };

  // Utilitaire pour convertir ArrayBuffer en base64
  const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  return {
    isSupported,
    permission,
    subscription,
    isRegistering,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
  };
};