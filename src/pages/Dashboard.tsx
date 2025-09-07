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
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold">Dashboard</h1>
            <Badge variant="outline">{profile?.user_type}</Badge>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Bienvenue, {profile?.full_name}
            </span>
            <Button variant="outline" size="sm" onClick={signOut}>
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto py-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="listings">Mes Annonces</TabsTrigger>
            <TabsTrigger value="orders">Commandes</TabsTrigger>
            <TabsTrigger value="organization">Organisation</TabsTrigger>
            <TabsTrigger value="profile">Profil</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Annonces Actives</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{userListings.filter(l => l.is_active).length}</div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Commandes Reçues</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{sellerOrders.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Mes Commandes</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{buyerOrders.length}</div>
                </CardContent>
              </Card>

              {userOrganization && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Membres</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{members.length}</div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="listings" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Mes Annonces</h2>
              <Dialog open={showCreateListing} onOpenChange={setShowCreateListing}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Créer une annonce
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nouvelle Annonce</DialogTitle>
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
            
            <div className="grid gap-4">
              {userListings.map((listing) => (
                <Card key={listing.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {listing.title}
                      <Badge variant={listing.is_active ? "default" : "secondary"}>
                        {listing.is_active ? "Actif" : "Inactif"}
                      </Badge>
                    </CardTitle>
                    <CardDescription>{listing.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div>
                        <p><strong>Quantité:</strong> {listing.quantity} {listing.unit}</p>
                        <p><strong>Prix:</strong> {listing.price_per_unit}€ / {listing.unit}</p>
                      </div>
                      <Badge variant="outline">{listing.status}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Commandes Reçues</h3>
                <div className="space-y-4">
                  {sellerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="text-base flex justify-between">
                          Commande #{order.id.slice(0, 8)}
                          <Badge variant={order.status === 'pending' ? 'destructive' : 'default'}>
                            {order.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p><strong>Quantité:</strong> {order.quantity}</p>
                        <p><strong>Total:</strong> {order.total_amount}€</p>
                        <p><strong>Acheteur:</strong> {order.profiles?.full_name}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4">Mes Commandes</h3>
                <div className="space-y-4">
                  {buyerOrders.map((order) => (
                    <Card key={order.id}>
                      <CardHeader>
                        <CardTitle className="text-base flex justify-between">
                          Commande #{order.id.slice(0, 8)}
                          <Badge variant={order.status === 'pending' ? 'destructive' : 'default'}>
                            {order.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p><strong>Produit:</strong> {order.listings?.title}</p>
                        <p><strong>Quantité:</strong> {order.quantity}</p>
                        <p><strong>Total:</strong> {order.total_amount}€</p>
                        <p><strong>Vendeur:</strong> {order.listings?.profiles?.full_name}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="organization" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Organisation</h2>
              {!userOrganization && (
                <Dialog open={showCreateOrg} onOpenChange={setShowCreateOrg}>
                  <DialogTrigger asChild>
                    <Button>
                      <Building2 className="h-4 w-4 mr-2" />
                      Créer une organisation
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Nouvelle Organisation</DialogTitle>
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

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profil</CardTitle>
                <CardDescription>
                  Gérez vos informations personnelles
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Nom complet</Label>
                    <p className="text-sm text-muted-foreground">{profile?.full_name}</p>
                  </div>
                  <div>
                    <Label>Téléphone</Label>
                    <p className="text-sm text-muted-foreground">{profile?.phone}</p>
                  </div>
                  <div>
                    <Label>Type d'utilisateur</Label>
                    <p className="text-sm text-muted-foreground">{profile?.user_type}</p>
                  </div>
                  {profile?.farm_name && (
                    <div>
                      <Label>Nom de la ferme</Label>
                      <p className="text-sm text-muted-foreground">{profile?.farm_name}</p>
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