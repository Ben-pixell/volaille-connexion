import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useListings } from "@/hooks/useListings";
import { useOrders } from "@/hooks/useOrders";
import { useOrganizations } from "@/hooks/useOrganizations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Package, ShoppingCart, Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { userListings, createListing } = useListings();
  const { buyerOrders, sellerOrders, createOrder } = useOrders();
  const { userOrganization, members, fetchOrganizationMembers, inviteMember, createOrganization } = useOrganizations();
  
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [showInviteMember, setShowInviteMember] = useState(false);
  
  const [listingForm, setListingForm] = useState({
    title: '',
    description: '',
    quantity: 0,
    price_per_unit: 0,
    unit: 'pièce',
    available_from: new Date().toISOString().split('T')[0]
  });

  const [orgForm, setOrgForm] = useState({
    name: '',
    description: '',
    slug: ''
  });

  const [inviteEmail, setInviteEmail] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    
    if (userOrganization) {
      fetchOrganizationMembers(userOrganization.id);
    }
  }, [user, userOrganization, navigate, fetchOrganizationMembers]);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    // This is simplified - you'd need to get poultry_type_id and region_id from selects
    const result = await createListing({
      ...listingForm,
      poultry_type_id: '123', // Would come from form
      region_id: '456', // Would come from form
      organization_id: userOrganization?.id
    });
    
    if (result?.data) {
      setShowCreateListing(false);
      setListingForm({
        title: '',
        description: '',
        quantity: 0,
        price_per_unit: 0,
        unit: 'pièce',
        available_from: new Date().toISOString().split('T')[0]
      });
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createOrganization(orgForm);
    if (result?.data) {
      setShowCreateOrg(false);
      setOrgForm({ name: '', description: '', slug: '' });
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (userOrganization) {
      const result = await inviteMember(userOrganization.id, inviteEmail);
      if (result?.data) {
        setShowInviteMember(false);
        setInviteEmail('');
      }
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      {/* Modern Header with Gradient */}
      <header className="relative bg-gradient-primary border-b border-primary/20 shadow-elegant">
        <div className="absolute inset-0 bg-gradient-primary opacity-90"></div>
        <div className="relative container flex h-20 items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <h1 className="text-2xl font-bold text-white">Dashboard</h1>
              <p className="text-sm text-white/80">Gérez votre activité agricole</p>
            </div>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30 hover:bg-white/30">
              {profile?.user_type}
            </Badge>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col text-right">
              <span className="text-sm font-medium text-white">
                Bienvenue, {profile?.full_name}
              </span>
              <span className="text-xs text-white/70">
                {user?.email}
              </span>
            </div>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={signOut}
              className="bg-white/10 text-white border-white/20 hover:bg-white/20 backdrop-blur-sm"
            >
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content with Enhanced Styling */}
      <main className="container mx-auto py-8 px-4">
        <Tabs defaultValue="overview" className="space-y-8">
          {/* Enhanced Tabs with Modern Design */}
          <div className="bg-card/50 backdrop-blur-sm rounded-xl border border-border/50 shadow-subtle p-2">
            <TabsList className="grid w-full grid-cols-5 bg-transparent gap-2">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-glow rounded-lg transition-all"
              >
                Vue d'ensemble
              </TabsTrigger>
              <TabsTrigger 
                value="listings"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-glow rounded-lg transition-all"
              >
                Mes Annonces
              </TabsTrigger>
              <TabsTrigger 
                value="orders"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-glow rounded-lg transition-all"
              >
                Commandes
              </TabsTrigger>
              <TabsTrigger 
                value="organization"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-glow rounded-lg transition-all"
              >
                Organisation
              </TabsTrigger>
              <TabsTrigger 
                value="profile"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-glow rounded-lg transition-all"
              >
                Profil
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Enhanced Overview Cards */}
          <TabsContent value="overview" className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm hover:scale-105">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    Annonces Actives
                  </CardTitle>
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">
                    {userListings.filter(l => l.is_active).length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {userListings.filter(l => l.is_active).length > 0 ? "Excellente activité" : "Créez votre première annonce"}
                  </p>
                </CardContent>
              </Card>
              
              <Card className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm hover:scale-105">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    Commandes Reçues
                  </CardTitle>
                  <div className="h-10 w-10 rounded-full bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors">
                    <ShoppingCart className="h-5 w-5 text-secondary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">
                    {sellerOrders.length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {sellerOrders.length > 0 ? "Nouvelles commandes" : "En attente de commandes"}
                  </p>
                </CardContent>
              </Card>

              <Card className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm hover:scale-105">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    Mes Commandes
                  </CardTitle>
                  <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                    <ShoppingCart className="h-5 w-5 text-accent" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">
                    {buyerOrders.length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {buyerOrders.length > 0 ? "Commandes en cours" : "Aucune commande"}
                  </p>
                </CardContent>
              </Card>

              {userOrganization && (
                <Card className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm hover:scale-105">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                      Membres
                    </CardTitle>
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground mb-1">
                      {members.length}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {members.length > 1 ? "Équipe collaborative" : "Organisation individuelle"}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Enhanced Listings Section */}
          <TabsContent value="listings" className="space-y-8">
            <div className="flex justify-between items-center bg-gradient-to-r from-card/50 to-transparent rounded-xl p-6 border border-border/50">
              <div>
                <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                  Mes Annonces
                </h2>
                <p className="text-muted-foreground mt-2">
                  Gérez vos produits et services agricoles
                </p>
              </div>
              <Dialog open={showCreateListing} onOpenChange={setShowCreateListing}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-primary hover:shadow-glow transition-all duration-300 hover:scale-105">
                    <Plus className="h-4 w-4 mr-2" />
                    Créer une annonce
                  </Button>
                </DialogTrigger>
                <DialogContent className="backdrop-blur-sm bg-card/95 border border-primary/20">
                  <DialogHeader>
                    <DialogTitle className="text-xl bg-gradient-primary bg-clip-text text-transparent">
                      Nouvelle Annonce
                    </DialogTitle>
                    <DialogDescription>
                      Créez une nouvelle annonce pour vos volailles
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateListing} className="space-y-4">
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
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={listingForm.description}
                        onChange={(e) => setListingForm(prev => ({ ...prev, description: e.target.value }))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="quantity">Quantité</Label>
                        <Input
                          id="quantity"
                          type="number"
                          value={listingForm.quantity}
                          onChange={(e) => setListingForm(prev => ({ ...prev, quantity: parseInt(e.target.value) }))}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="price">Prix unitaire (€)</Label>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          value={listingForm.price_per_unit}
                          onChange={(e) => setListingForm(prev => ({ ...prev, price_per_unit: parseFloat(e.target.value) }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="unit">Unité</Label>
                        <Select value={listingForm.unit} onValueChange={(value) => setListingForm(prev => ({ ...prev, unit: value }))}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pièce">Pièce</SelectItem>
                            <SelectItem value="kg">Kilogramme</SelectItem>
                            <SelectItem value="lot">Lot</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="date">Disponible à partir de</Label>
                        <Input
                          id="date"
                          type="date"
                          value={listingForm.available_from}
                          onChange={(e) => setListingForm(prev => ({ ...prev, available_from: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full">Créer l'annonce</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid gap-6">
              {userListings.length === 0 ? (
                <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/5">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                      Aucune annonce pour le moment
                    </h3>
                    <p className="text-sm text-muted-foreground text-center max-w-sm">
                      Créez votre première annonce pour commencer à vendre vos produits agricoles
                    </p>
                  </CardContent>
                </Card>
              ) : (
                userListings.map((listing) => (
                  <Card key={listing.id} className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm hover:scale-[1.02]">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center justify-between text-lg">
                        <span className="group-hover:text-primary transition-colors">{listing.title}</span>
                        <Badge 
                          variant={listing.is_active ? "default" : "secondary"}
                          className={listing.is_active ? "bg-primary shadow-glow" : ""}
                        >
                          {listing.is_active ? "Actif" : "Inactif"}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="text-base">{listing.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center">
                        <div className="space-y-2">
                          <p className="flex items-center gap-2">
                            <span className="text-sm font-medium text-muted-foreground">Quantité:</span>
                            <span className="font-semibold">{listing.quantity} {listing.unit}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <span className="text-sm font-medium text-muted-foreground">Prix:</span>
                            <span className="font-semibold text-primary">{listing.price_per_unit}€ / {listing.unit}</span>
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-muted/50">{listing.status}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Enhanced Orders Section */}
          <TabsContent value="orders" className="space-y-8">
            <div className="bg-gradient-to-r from-card/50 to-transparent rounded-xl p-6 border border-border/50 mb-6">
              <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                Gestion des Commandes
              </h2>
              <p className="text-muted-foreground mt-2">
                Suivez vos ventes et achats
              </p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-secondary/20 flex items-center justify-center">
                    <ShoppingCart className="h-4 w-4 text-secondary" />
                  </div>
                  <h3 className="text-xl font-semibold">Commandes Reçues</h3>
                </div>
                <div className="space-y-4">
                  {sellerOrders.length === 0 ? (
                    <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/5">
                      <CardContent className="flex flex-col items-center justify-center py-8">
                        <ShoppingCart className="h-8 w-8 text-muted-foreground/50 mb-3" />
                        <p className="text-sm text-muted-foreground">Aucune commande reçue</p>
                      </CardContent>
                    </Card>
                  ) : (
                    sellerOrders.map((order) => (
                      <Card key={order.id} className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex justify-between items-center">
                            <span className="font-mono">#{order.id.slice(0, 8)}</span>
                            <Badge 
                              variant={order.status === 'pending' ? 'destructive' : 'default'}
                              className={order.status !== 'pending' ? "bg-primary shadow-glow" : ""}
                            >
                              {order.status}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Quantité:</span>
                            <span className="font-semibold">{order.quantity}</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Total:</span>
                            <span className="font-semibold text-primary">{order.total_amount}€</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Acheteur:</span>
                            <span className="font-semibold">{order.profiles?.full_name}</span>
                          </p>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-accent/20 flex items-center justify-center">
                    <ShoppingCart className="h-4 w-4 text-accent" />
                  </div>
                  <h3 className="text-xl font-semibold">Mes Commandes</h3>
                </div>
                <div className="space-y-4">
                  {buyerOrders.length === 0 ? (
                    <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/5">
                      <CardContent className="flex flex-col items-center justify-center py-8">
                        <ShoppingCart className="h-8 w-8 text-muted-foreground/50 mb-3" />
                        <p className="text-sm text-muted-foreground">Aucune commande passée</p>
                      </CardContent>
                    </Card>
                  ) : (
                    buyerOrders.map((order) => (
                      <Card key={order.id} className="group hover:shadow-elegant transition-all duration-300 border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex justify-between items-center">
                            <span className="font-mono">#{order.id.slice(0, 8)}</span>
                            <Badge 
                              variant={order.status === 'pending' ? 'destructive' : 'default'}
                              className={order.status !== 'pending' ? "bg-primary shadow-glow" : ""}
                            >
                              {order.status}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Produit:</span>
                            <span className="font-semibold">{order.listings?.title}</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Quantité:</span>
                            <span className="font-semibold">{order.quantity}</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Total:</span>
                            <span className="font-semibold text-primary">{order.total_amount}€</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground">Vendeur:</span>
                            <span className="font-semibold">{order.listings?.profiles?.full_name}</span>
                          </p>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Enhanced Organization Section */}
          <TabsContent value="organization" className="space-y-8">
             <div className="bg-gradient-to-r from-card/50 to-transparent rounded-xl p-6 border border-border/50">
               <div className="flex justify-between items-center">
                 <div>
                   <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                     Organisation
                   </h2>
                   <p className="text-muted-foreground mt-2">
                     Gérez votre structure agricole
                   </p>
                 </div>
                 {!userOrganization && (
                   <Dialog open={showCreateOrg} onOpenChange={setShowCreateOrg}>
                     <DialogTrigger asChild>
                       <Button className="bg-gradient-primary hover:shadow-glow transition-all duration-300 hover:scale-105">
                         <Building2 className="h-4 w-4 mr-2" />
                         Créer une organisation
                       </Button>
                     </DialogTrigger>
                     <DialogContent className="backdrop-blur-sm bg-card/95 border border-primary/20">
                       <DialogHeader>
                         <DialogTitle className="text-xl bg-gradient-primary bg-clip-text text-transparent">
                           Nouvelle Organisation
                         </DialogTitle>
                         <DialogDescription>
                           Créez votre organisation pour gérer votre activité
                         </DialogDescription>
                       </DialogHeader>
                    <form onSubmit={handleCreateOrg} className="space-y-4">
                      <div>
                        <Label htmlFor="name">Nom de l'organisation</Label>
                        <Input
                          id="name"
                          value={orgForm.name}
                          onChange={(e) => setOrgForm(prev => ({ ...prev, name: e.target.value }))}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="slug">Identifiant unique</Label>
                        <Input
                          id="slug"
                          value={orgForm.slug}
                          onChange={(e) => setOrgForm(prev => ({ ...prev, slug: e.target.value }))}
                          placeholder="mon-organisation"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={orgForm.description}
                          onChange={(e) => setOrgForm(prev => ({ ...prev, description: e.target.value }))}
                        />
                      </div>
                      <Button type="submit" className="w-full">Créer l'organisation</Button>
                    </form>
                  </DialogContent>
                 </Dialog>
               )}
             </div>
           </div>

            {userOrganization ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{userOrganization.name}</CardTitle>
                    <CardDescription>{userOrganization.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p><strong>Identifiant:</strong> {userOrganization.slug}</p>
                    <p><strong>Membres:</strong> {members.length}</p>
                  </CardContent>
                </Card>

                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Membres</h3>
                  <Dialog open={showInviteMember} onOpenChange={setShowInviteMember}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Inviter un membre
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Inviter un Membre</DialogTitle>
                        <DialogDescription>
                          Invitez un membre à rejoindre votre organisation
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleInviteMember} className="space-y-4">
                        <div>
                          <Label htmlFor="email">Email ou nom de l'utilisateur</Label>
                          <Input
                            id="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            required
                          />
                        </div>
                        <Button type="submit" className="w-full">Inviter</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="space-y-2">
                  {members.map((member) => (
                    <Card key={member.id}>
                      <CardContent className="flex items-center justify-between p-4">
                        <div>
                          <p className="font-medium">{member.profiles?.full_name}</p>
                          <p className="text-sm text-muted-foreground">{member.profiles?.phone}</p>
                        </div>
                        <Badge variant="outline">{member.role}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Aucune Organisation</CardTitle>
                  <CardDescription>
                    Vous n'avez pas encore d'organisation. Créez-en une pour gérer votre activité et collaborer avec d'autres membres.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </TabsContent>

          {/* Enhanced Profile Section */}
          <TabsContent value="profile" className="space-y-8">
            <div className="bg-gradient-to-r from-card/50 to-transparent rounded-xl p-6 border border-border/50">
              <h2 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                Mon Profil
              </h2>
              <p className="text-muted-foreground mt-2">
                Informations personnelles et professionnelles
              </p>
            </div>
            
            <Card className="border-0 bg-gradient-to-br from-card via-card/95 to-card/90 backdrop-blur-sm shadow-elegant">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-gradient-primary flex items-center justify-center text-white text-2xl font-bold">
                    {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <CardTitle className="text-2xl">{profile?.full_name}</CardTitle>
                    <CardDescription className="text-base mt-1">
                      {user?.email}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Nom complet</Label>
                    <p className="text-base font-semibold bg-muted/50 p-3 rounded-lg">
                      {profile?.full_name || 'Non renseigné'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Téléphone</Label>
                    <p className="text-base font-semibold bg-muted/50 p-3 rounded-lg">
                      {profile?.phone || 'Non renseigné'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Type d'utilisateur</Label>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                        {profile?.user_type}
                      </Badge>
                    </div>
                  </div>
                  {profile?.farm_name && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Nom de la ferme</Label>
                      <p className="text-base font-semibold bg-muted/50 p-3 rounded-lg">
                        {profile?.farm_name}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;