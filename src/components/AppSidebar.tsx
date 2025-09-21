import { 
  Home, 
  Package, 
  ShoppingCart, 
  MessageSquare, 
  Building2, 
  CreditCard, 
  User, 
  Plus,
  Star,
  Shield
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useUserRoles } from "@/hooks/useUserRoles";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Vue d'ensemble", url: "/dashboard", icon: Home },
  { title: "Messages", url: "/messages", icon: MessageSquare },
];

const breederItems = [
  { title: "Mes Annonces", url: "/dashboard?tab=listings", icon: Package },
  { title: "Commandes reçues", url: "/dashboard?tab=orders", icon: ShoppingCart },
];

const buyerItems = [
  { title: "Mes Commandes", url: "/dashboard?tab=buyer-orders", icon: ShoppingCart },
  { title: "Avis & Notes", url: "/reviews", icon: Star },
];

const adminItems = [
  { title: "Administration", url: "/admin", icon: Shield },
];

const settingsItems = [
  { title: "Organisation", url: "/dashboard?tab=organization", icon: Building2 },
  { title: "Abonnement", url: "/dashboard?tab=billing", icon: CreditCard },
  { title: "Profil", url: "/dashboard?tab=profile", icon: User },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { isBreeder, isAdmin } = useUserRoles();
  const currentPath = location.pathname + location.search;
  const collapsed = state === "collapsed";

  const isActive = (url: string) => {
    if (url === "/dashboard" && location.pathname === "/dashboard" && !location.search) {
      return true;
    }
    return currentPath === url || location.pathname === url;
  };

  const getNavCls = (url: string) =>
    isActive(url) ? "bg-primary/10 text-primary font-medium border-r-2 border-primary" : "hover:bg-muted/50";

  return (
    <Sidebar
      className={collapsed ? "w-14" : "w-48 sm:w-56 lg:w-64"}
      collapsible="icon"
    >
      <SidebarTrigger className="m-1 sm:m-2 self-end" />

      <SidebarContent className="pt-2 sm:pt-4">
        {/* Navigation principale */}
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className={getNavCls(item.url)}>
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Section Éleveur */}
        {isBreeder() && (
          <SidebarGroup>
            <SidebarGroupLabel>Élevage</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {breederItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className={getNavCls(item.url)}>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Section Acheteur */}
        <SidebarGroup>
          <SidebarGroupLabel>Achats</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {buyerItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className={getNavCls(item.url)}>
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Section Administration */}
        {isAdmin() && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className={getNavCls(item.url)}>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Section Paramètres */}
        <SidebarGroup>
          <SidebarGroupLabel>Paramètres</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems
                .filter((item) => {
                  // Seuls les éleveurs peuvent accéder à Organisation et Abonnement
                  if (item.title === "Organisation" || item.title === "Abonnement") {
                    return isBreeder();
                  }
                  return true;
                })
                .map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className={getNavCls(item.url)}>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}