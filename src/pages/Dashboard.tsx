import { useState } from "react";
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

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { organizations, currentOrganization, createOrganization } = useOrganizations();
  const { userListings, createListing } = useListings();
  const { buyerOrders, sellerOrders } = useOrders();
  const { subscription, hasActiveSubscription } = useBilling();
  const { isBreeder, isAdmin } = useUserRoles();
  
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showCreateOrganization, setShowCreateOrganization] = useState(false);
  const [listingForm, setListingForm] = useState({
    title: '',
    description: '',
    product_type: '',
    quantity: 0,
    price: 0,
    unit: 'kg'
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

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrganization) return;

    const result = await createListing({
      organization_id: currentOrganization.id,
      title: listingForm.title,
      description: listingForm.description,
      product_type: listingForm.product_type,
      quantity: listingForm.quantity,
      price: listingForm.price,
      unit: listingForm.unit
    });

    if (result && !result.error) {
      setShowCreateListing(false);
      setListingForm({
        title: '',
        description: '',
        product_type: '',
        quantity: 0,
        price: 0,
        unit: 'kg'
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-primary">Easy-Volaille</h1>
            {profile && (
              <Badge variant="outline">
                {profile.username}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isBreeder() && (
              <Button 
                onClick={() => window.location.href = '/create-listing'}
                className="gradient-primary text-white"
                size="sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                Créer une annonce
              </Button>
            )}
            <NotificationCenter />
            <Button variant="outline" size="sm" onClick={() => window.location.href = '/messages'}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
            </Button>
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Paramètres
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="listings">Mes Annonces</TabsTrigger>
            <TabsTrigger value="orders">Commandes</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
            <TabsTrigger value="organization">Organisation</TabsTrigger>
            <TabsTrigger value="billing">Abonnement</TabsTrigger>
            <TabsTrigger value="profile">Profil</TabsTrigger>
          </TabsList>

          {/* Vue d'ensemble */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Mes Annonces</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{userListings.length}</div>
                  <p className="text-xs text-muted-foreground">
                    Annonces actives
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Commandes reçues</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{sellerOrders.length}</div>
                  <p className="text-xs text-muted-foreground">
                    En attente
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Mes Commandes</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{buyerOrders.length}</div>
                  <p className="text-xs text-muted-foreground">
                    Total passées
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Organisation</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{organizations.length}</div>
                  <p className="text-xs text-muted-foreground">
                    Organisations
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Actions rapides */}
            <Card>
              <CardHeader>
                <CardTitle>Actions rapides</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  {currentOrganization && (
                    <Button onClick={() => setShowCreateListing(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Annonce
                    </Button>
                  )}
                  {!currentOrganization && (
                    <Button onClick={() => setShowCreateOrganization(true)}>
                      <Building2 className="h-4 w-4 mr-2" />
                      Créer une Organisation
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Mes Annonces */}
          <TabsContent value="listings" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Mes Annonces</h2>
            {isBreeder() && currentOrganization && (
              <Button onClick={() => setShowCreateListing(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nouvelle Annonce
              </Button>
            )}
            </div>

            {showCreateListing && (
              <Card>
                <CardHeader>
                  <CardTitle>Créer une nouvelle annonce</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateListing} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="title">Titre</Label>
                        <Input
                          id="title"
                          value={listingForm.title}
                          onChange={(e) => setListingForm(prev => ({ ...prev, title: e.target.value }))}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="product_type">Type de volaille</Label>
                        <Input
                          id="product_type"
                          value={listingForm.product_type}
                          onChange={(e) => setListingForm(prev => ({ ...prev, product_type: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={listingForm.description}
                        onChange={(e) => setListingForm(prev => ({ ...prev, description: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="quantity">Quantité</Label>
                        <Input
                          id="quantity"
                          type="number"
                          value={listingForm.quantity}
                          onChange={(e) => setListingForm(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="price">Prix</Label>
                        <Input
                          id="price"
                          type="number"
                          value={listingForm.price}
                          onChange={(e) => setListingForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="unit">Unité</Label>
                        <Input
                          id="unit"
                          value={listingForm.unit}
                          onChange={(e) => setListingForm(prev => ({ ...prev, unit: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <Button type="submit">Créer l'annonce</Button>
                      <Button type="button" variant="outline" onClick={() => setShowCreateListing(false)}>
                        Annuler
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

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
                    <p className="text-muted-foreground mb-2">{listing.description}</p>
                    <div className="flex gap-4 text-sm">
                      <span>Type: {listing.product_type}</span>
                      <span>Quantité: {listing.quantity} {listing.unit}</span>
                      <span>Prix: {listing.price} FCFA/{listing.unit}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Commandes */}
          <TabsContent value="orders" className="space-y-6">
            <h2 className="text-2xl font-bold">Commandes</h2>
            
            <Tabs defaultValue="received" className="space-y-4">
              <TabsList>
                <TabsTrigger value="received">Commandes reçues</TabsTrigger>
                <TabsTrigger value="placed">Commandes passées</TabsTrigger>
              </TabsList>
              
              <TabsContent value="received">
                <div className="grid gap-4">
                  {sellerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          Commande #{order.id.slice(0, 8)}
                          <Badge>{order.status}</Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <p>Montant: {order.total_amount} FCFA</p>
                          {order.delivery_address && (
                            <p>Adresse: {order.delivery_address}</p>
                          )}
                          {order.notes && (
                            <p>Notes: {order.notes}</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="placed">
                <div className="grid gap-4">
                  {buyerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          Commande #{order.id.slice(0, 8)}
                          <Badge>{order.status}</Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <p>Montant: {order.total_amount} FCFA</p>
                          {order.delivery_address && (
                            <p>Adresse: {order.delivery_address}</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Messages */}
          <TabsContent value="messages" className="space-y-6">
            <MessagingCenter />
          </TabsContent>

          {/* Organisation */}
          <TabsContent value="organization" className="space-y-6">
            <h2 className="text-2xl font-bold">Organisation</h2>
            
            {currentOrganization ? (
              <Card>
                <CardHeader>
                  <CardTitle>{currentOrganization.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{currentOrganization.description}</p>
                  <p className="text-sm mt-2">Slug: {currentOrganization.slug}</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground mb-4">
                    Vous n'appartenez à aucune organisation
                  </p>
                  <div className="flex justify-center">
                    <Button onClick={() => setShowCreateOrganization(true)} className="gradient-primary text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Créer une organisation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Abonnement */}
          <TabsContent value="billing" className="space-y-6">
            <h2 className="text-2xl font-bold">Abonnement et Facturation</h2>
            
            {hasActiveSubscription() && (
              <Card>
                <CardHeader>
                  <CardTitle>Statut actuel</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Badge className="bg-green-100 text-green-800">
                      Actif - {subscription?.plan}
                    </Badge>
                    <p className="text-sm text-muted-foreground">
                      Expire le: {subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString('fr-FR') : 'N/A'}
                    </p>
                    {subscription?.amount && (
                      <p className="text-sm">
                        Montant: {subscription.amount} {subscription.currency}/mois
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <div>
              <h3 className="text-lg font-semibold mb-4">Choisir un plan</h3>
              <SubscriptionPlans organizationId={currentOrganization?.id} />
            </div>

            <div className="mt-8">
              <PaymentHistory />
            </div>
          </TabsContent>

          {/* Profil */}
          <TabsContent value="profile" className="space-y-6">
            <h2 className="text-2xl font-bold">Mon Profil</h2>
            
            {profile && (
              <Card>
                <CardHeader>
                  <CardTitle>Informations personnelles</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Nom d'utilisateur</Label>
                      <p className="text-sm font-medium">{profile.username}</p>
                    </div>
                    <div>
                      <Label>Nom complet</Label>
                      <p className="text-sm font-medium">{profile.full_name}</p>
                    </div>
                  </div>
                  <div>
                    <Label>Ville</Label>
                    <p className="text-sm font-medium">{profile.city}</p>
                  </div>
                  <div>
                    <Label>Email</Label>
                    <p className="text-sm font-medium">{user.email}</p>
                  </div>
                  <Button variant="outline">Modifier le profil</Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Modal de création d'organisation */}
        <CreateOrganizationModal 
          isOpen={showCreateOrganization}
          onClose={() => setShowCreateOrganization(false)}
          onSuccess={() => {
            // Rafraîchir les données des organisations
            window.location.reload();
          }}
        />
      </div>
    </div>
  );
};

const CreateOrganizationModal = ({ 
  isOpen, 
  onClose, 
  onSuccess 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSuccess: () => void;
}) => {
  const { createOrganization } = useOrganizations();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    slug: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      // Auto-generate slug from name
      ...(field === 'name' && { 
        slug: value.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim()
      })
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const result = await createOrganization({
        name: formData.name,
        description: formData.description,
        slug: formData.slug
      });

      if (result && !result.error) {
        toast.success("Organisation créée avec succès !");
        setFormData({ name: "", description: "", slug: "" });
        onSuccess();
        onClose();
      } else {
        toast.error(result?.error || "Erreur lors de la création");
      }
    } catch (error) {
      console.error('Error creating organization:', error);
      toast.error("Erreur lors de la création de l'organisation");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            Créer une organisation
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="org-name">Nom de l'organisation</Label>
            <Input
              id="org-name"
              placeholder="Élevage Akwaba"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-slug">Identifiant unique (slug)</Label>
            <Input
              id="org-slug"
              placeholder="elevage-akwaba"
              value={formData.slug}
              onChange={(e) => handleInputChange('slug', e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">
              Utilisé dans l'URL de votre profil public
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-description">Description (optionnelle)</Label>
            <Textarea
              id="org-description"
              placeholder="Spécialisé dans l'élevage de poulets de chair..."
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="gradient-primary text-white flex-1"
              disabled={isLoading}
            >
              {isLoading ? "Création..." : "Créer l'organisation"}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
            >
              Annuler
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default Dashboard;