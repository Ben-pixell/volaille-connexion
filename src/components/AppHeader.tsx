import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sprout, Settings, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useUserRoles } from "@/hooks/useUserRoles";
import NotificationCenter from "@/components/NotificationCenter";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useNavigate } from "react-router-dom";

interface AppHeaderProps {
  showSidebarTrigger?: boolean;
}

const AppHeader = ({ showSidebarTrigger = false }: AppHeaderProps) => {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { roles } = useUserRoles();
  const navigate = useNavigate();

  const getRoleBadgeText = () => {
    if (roles.includes('admin')) return 'Admin';
    if (roles.includes('eleveur')) return 'Éleveur';
    if (roles.includes('acheteur')) return 'Acheteur';
    return 'Utilisateur';
  };

  const getRoleBadgeVariant = () => {
    if (roles.includes('admin')) return 'destructive';
    if (roles.includes('eleveur')) return 'default';
    return 'secondary';
  };

  return (
    <header className="border-b bg-white/95 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-4">
          {showSidebarTrigger && <SidebarTrigger />}
          
          <button 
            onClick={() => navigate(user ? '/dashboard' : '/')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Sprout className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold gradient-primary bg-clip-text text-transparent">
              Easy-Volaille
            </span>
          </button>

          {user && profile && (
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {profile.username}
              </Badge>
              <Badge variant={getRoleBadgeVariant() as any}>
                {getRoleBadgeText()}
              </Badge>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <>
              <NotificationCenter />
              <Button variant="outline" size="sm" onClick={() => navigate('/profile')}>
                <Settings className="h-4 w-4 mr-2" />
                Paramètres
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4 mr-2" />
                Déconnexion
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppHeader;