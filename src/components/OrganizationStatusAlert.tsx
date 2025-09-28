import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Ban, Clock } from 'lucide-react';
import { useOrganizations } from '@/hooks/useOrganizations';
import { useUserRoles } from '@/hooks/useUserRoles';

export const OrganizationStatusAlert = () => {
  const { currentOrganization } = useOrganizations();
  const { isBreeder } = useUserRoles();

  // Only show to breeders with organizations that are not active
  if (!isBreeder() || !currentOrganization || currentOrganization.status === 'active') {
    return null;
  }

  const getAlertContent = () => {
    switch (currentOrganization.status) {
      case 'suspended':
        return {
          icon: <Ban className="h-4 w-4" />,
          title: 'Organisation suspendue',
          description: `Votre organisation "${currentOrganization.name}" a été suspendue par l'administration. Vous ne pouvez plus créer d'annonces ni recevoir de nouvelles commandes. Contactez l'administration pour plus d'informations.`,
          variant: 'destructive' as const
        };
      
      case 'pending':
        return {
          icon: <Clock className="h-4 w-4" />,
          title: 'Organisation en attente',
          description: `Votre organisation "${currentOrganization.name}" est en attente d'approbation. Vous ne pouvez pas encore créer d'annonces.`,
          variant: 'default' as const
        };
      
      default:
        return {
          icon: <AlertTriangle className="h-4 w-4" />,
          title: 'Organisation non active',
          description: `Le statut de votre organisation "${currentOrganization.name}" ne permet pas de créer des annonces. Contactez l'administration.`,
          variant: 'destructive' as const
        };
    }
  };

  const alertContent = getAlertContent();

  return (
    <Alert variant={alertContent.variant} className="mb-6">
      {alertContent.icon}
      <AlertTitle>{alertContent.title}</AlertTitle>
      <AlertDescription>{alertContent.description}</AlertDescription>
    </Alert>
  );
};