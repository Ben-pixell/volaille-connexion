import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useListings } from "@/hooks/useListings";
import { useOrders } from "@/hooks/useOrders";
import { useBilling } from "@/hooks/useBilling";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Building2, Package, ShoppingCart, Users, Plus, Settings, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import NotificationCenter from "@/components/NotificationCenter";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import PaymentHistory from "@/components/PaymentHistory";
import MessagingCenter from "@/components/MessagingCenter";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import AppHeader from "@/components/AppHeader";

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { organizations, currentOrganization, createOrganization } = useOrganizations();
  const { userListings, createListing } = useListings();
  const { buyerOrders, sellerOrders } = useOrders();
  const { subscription, hasActiveSubscription } = useBilling();
  const { isBreeder, isAdmin } = useUserRoles();
  
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const [showCreateOrganization, setShowCreateOrganization] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: '',
    description: '',
    slug: ''
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <p className="text-center">Vous devez être connecté pour accéder au dashboard</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createOrganization(orgForm);
    if (result && !result.error) {
      setShowCreateOrganization(false);
      setOrgForm({ name: '', description: '', slug: '' });
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col">
          <AppHeader showSidebarTrigger />
          <main className="flex-1 p-6 bg-muted/5">
            <Tabs value={activeTab} className="space-y-6">
              <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">
                  <span className="gradient-primary bg-clip-text text-transparent">
                    Dashboard
                  </span>
                </h1>
              </div>

              {/* Vue d'ensemble */}
              <TabsContent value="overview" className="space-y-6">
                <div className={`grid grid-cols-1 gap-6 ${isBreeder() ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                  <Card className="gradient-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Mes Annonces</CardTitle>
                      <Package className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{userListings.length}</div>
                      <p className="text-xs text-muted-foreground">
                        annonces actives
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card className="gradient-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Commandes</CardTitle>
                      <ShoppingCart className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{buyerOrders.length + sellerOrders.length}</div>
                      <p className="text-xs text-muted-foreground">
                        commandes totales
                      </p>
                    </CardContent>
                  </Card>
                  
                  {/* Carte Organisations - Réservée aux éleveurs */}
                  {isBreeder() && (
                    <Card className="gradient-card">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Organisations</CardTitle>
                        <Building2 className="h-4 w-4 text-primary" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{organizations.length}</div>
                        <p className="text-xs text-muted-foreground">
                          organisations
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Mes Annonces */}
              <TabsContent value="listings" className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Mes Annonces</h2>
                  {isBreeder() && currentOrganization && (
                    <Button onClick={() => window.location.href = '/create-listing'}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Annonce
                    </Button>
                  )}
                </div>

                <div className="grid gap-4">
                  {userListings.map((listing) => (
                    <Card key={listing.id}>
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          {listing.title}
                          <Badge variant={listing.availability ? "default" : "secondary"}>
                            {listing.availability ? "Active" : "Inactive"}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground">{listing.description}</p>
                        <div className="flex gap-4 mt-2 text-sm">
                          <span>Type: {listing.product_type}</span>
                          <span>Quantité: {listing.quantity} {listing.unit}</span>
                          <span>Prix: {listing.price} FCFA/{listing.unit}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {userListings.length === 0 && (
                    <Card>
                      <CardContent className="text-center py-8">
                        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">Aucune annonce créée</p>
                        {isBreeder() && currentOrganization && (
                          <Button className="mt-4" onClick={() => window.location.href = '/create-listing'}>
                            Créer ma première annonce
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Commandes */}
              <TabsContent value="orders" className="space-y-6">
                <h2 className="text-2xl font-bold">Commandes reçues</h2>
                <div className="grid gap-4">
                  {sellerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          Commande #{order.id.slice(-8)}
                          <Badge variant="outline">
                            {order.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>Montant: {order.total_amount} FCFA</p>
                        <p className="text-sm text-muted-foreground">
                          Créée le: {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                  {sellerOrders.length === 0 && (
                    <Card>
                      <CardContent className="text-center py-8">
                        <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">Aucune commande reçue</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Commandes acheteur */}
              <TabsContent value="buyer-orders" className="space-y-6">
                <h2 className="text-2xl font-bold">Mes Commandes</h2>
                <div className="grid gap-4">
                  {buyerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          Commande #{order.id.slice(-8)}
                          <Badge variant="outline">
                            {order.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>Montant: {order.total_amount} FCFA</p>
                        <p className="text-sm text-muted-foreground">
                          Créée le: {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                  {buyerOrders.length === 0 && (
                    <Card>
                      <CardContent className="text-center py-8">
                        <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">Aucune commande passée</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Messages */}
              <TabsContent value="messages" className="space-y-6">
                <MessagingCenter />
              </TabsContent>

              {/* Organisation - Réservé aux éleveurs */}
              {isBreeder() && (
                <TabsContent value="organization" className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">Mon Organisation</h2>
                    <Button onClick={() => setShowCreateOrganization(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Organisation
                    </Button>
                  </div>

                  {showCreateOrganization && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Créer une nouvelle organisation</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={handleCreateOrganization} className="space-y-4">
                          <div>
                            <Label htmlFor="name">Nom de l'organisation</Label>
                            <Input
                              id="name"
                              value={orgForm.name}
                              onChange={(e) => setOrgForm(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Mon Élevage"
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="slug">Identifiant unique</Label>
                            <Input
                              id="slug"
                              value={orgForm.slug}
                              onChange={(e) => setOrgForm(prev => ({ ...prev, slug: e.target.value }))}
                              placeholder="mon-elevage"
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                              id="description"
                              value={orgForm.description}
                              onChange={(e) => setOrgForm(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Description de votre élevage..."
                            />
                          </div>
                          <div className="flex gap-4">
                            <Button type="submit">Créer</Button>
                            <Button type="button" variant="outline" onClick={() => setShowCreateOrganization(false)}>
                              Annuler
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid gap-4">
                    {organizations.map((org) => (
                      <Card key={org.id}>
                        <CardHeader>
                          <CardTitle>{org.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-muted-foreground">{org.description || "Aucune description"}</p>
                          <p className="text-sm text-muted-foreground mt-2">
                            Créée le: {new Date(org.created_at).toLocaleDateString()}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                    {organizations.length === 0 && !showCreateOrganization && (
                      <Card>
                        <CardContent className="text-center py-8">
                          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <p className="text-muted-foreground">Aucune organisation créée</p>
                          <Button className="mt-4" onClick={() => setShowCreateOrganization(true)}>
                            Créer ma première organisation
                          </Button>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* Abonnement - Réservé aux éleveurs */}
              {isBreeder() && (
                <TabsContent value="billing" className="space-y-6">
                  <h2 className="text-2xl font-bold">Abonnement & Facturation</h2>
                  
                  <div className="grid gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Statut d'abonnement</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Badge variant={hasActiveSubscription ? "default" : "secondary"}>
                          {hasActiveSubscription ? "Actif" : "Inactif"}
                        </Badge>
                        {subscription && (
                          <div className="mt-4 space-y-2">
                            <p><strong>Plan:</strong> {subscription.plan}</p>
                            <p><strong>Statut:</strong> {subscription.status}</p>
                            {subscription.current_period_end && (
                              <p><strong>Expire le:</strong> {new Date(subscription.current_period_end).toLocaleDateString()}</p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <SubscriptionPlans />
                    <PaymentHistory />
                  </div>
                </TabsContent>
              )}

              {/* Profil */}
              <TabsContent value="profile" className="space-y-6">
                <h2 className="text-2xl font-bold">Mon Profil</h2>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Informations personnelles</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {profile && (
                      <>
                        <div>
                          <Label>Nom d'utilisateur</Label>
                          <p className="text-sm text-muted-foreground">{profile.username}</p>
                        </div>
                        <div>
                          <Label>Nom complet</Label>
                          <p className="text-sm text-muted-foreground">{profile.full_name}</p>
                        </div>
                        <div>
                          <Label>Ville</Label>
                          <p className="text-sm text-muted-foreground">{profile.city}</p>
                        </div>
                        <div>
                          <Label>Email</Label>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                        <div>
                          <Label>Membre depuis</Label>
                          <p className="text-sm text-muted-foreground">
                            {new Date(profile.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Dashboard;