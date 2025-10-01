import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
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
import { useMessaging } from "@/hooks/useMessaging";
import { useBilling } from "@/hooks/useBilling";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Building2, Package, ShoppingCart, Users, Plus, Settings, MessageSquare, MessageCircle, ArrowLeft, MapPin, Search, RotateCcw, CheckCircle, XCircle, Truck, Clock, Check, Crown } from "lucide-react";
import { toast } from "sonner";
import NotificationCenter from "@/components/NotificationCenter";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import PaymentHistory from "@/components/PaymentHistory";
import MessagingCenter from "@/components/MessagingCenter";
import { OrderModal } from "@/components/OrderModal";
import { ReviewRequestModal } from "@/components/ReviewRequestModal";
import type { Tables } from "@/integrations/supabase/types";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import AppHeader from "@/components/AppHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrialStatus } from "@/components/TrialStatus";
import { UsageLimitsCard } from "@/components/UsageLimitsCard";
import { OrganizationStatusAlert } from "@/components/OrganizationStatusAlert";
import { ImageUploader } from "@/components/ui/image-uploader";
import { StockRealtimeDemo } from "@/components/StockRealtimeDemo";
import Chatbot from "@/components/Chatbot";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { organizations, currentOrganization, createOrganization } = useOrganizations();
  const { listings, userListings, createListing } = useListings();
  const { buyerOrders, sellerOrders, loading: ordersLoading, reviewRequestModal, closeReviewRequestModal, fetchAllOrders, confirmOrder, cancelOrder, updateOrderStatus } = useOrders();
  const { startConversation } = useMessaging();
  const { subscription, hasActiveSubscription, formatPlanName } = useBilling();
  const { isBreeder, isAdmin } = useUserRoles();
  
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const [showCreateOrganization, setShowCreateOrganization] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: '',
    description: '',
    slug: ''
  });

  // État pour le filtre des annonces
  const [filterType, setFilterType] = useState<'city' | 'product'>('product');
  const [filterTerm, setFilterTerm] = useState('');
  const [filteredListings, setFilteredListings] = useState(listings);
  
  // État pour la commande
  const [selectedListing, setSelectedListing] = useState<Tables<'listings'> | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

  const handleOrder = (listing: Tables<'listings'>) => {
    setSelectedListing(listing);
    setIsOrderModalOpen(true);
  };

  const closeOrderModal = () => {
    setIsOrderModalOpen(false);
    setSelectedListing(null);
  };

  const handleContact = async (listing: Tables<'listings'>) => {
    if (!user) {
      toast.error("Vous devez être connecté pour contacter un éleveur");
      return;
    }

    if (!listing.created_by) {
      toast.error("Impossible de contacter cet éleveur");
      return;
    }

    if (listing.created_by === user.id) {
      toast.error("Vous ne pouvez pas vous contacter vous-même");
      return;
    }

    try {
      const conversationId = await startConversation(listing.created_by);
      if (conversationId) {
        toast.success("Redirection vers la messagerie...");
        navigate(`/messages?contact=${listing.created_by}`);
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error("Erreur lors de l'ouverture de la conversation");
    }
  };

  // Form state for listing creation
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    product_type: "",
    quantity: "",
    stock_initial: "",
    unit: "",
    price: "",
    organization_id: "",
    availability: true,
    harvest_date: "",
    sale_date: "",
    certification: "",
    location: "",
    photos: [] as string[]
  });

  // Mettre à jour les annonces filtrées quand les annonces changent
  useEffect(() => {
    if (filterTerm.trim()) {
      handleFilter();
    } else {
      setFilteredListings(listings);
    }
  }, [listings, filterTerm, filterType]);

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

  // Fonctions de gestion du filtre
  const handleFilter = () => {
    if (!filterTerm.trim()) {
      setFilteredListings(listings);
      return;
    }

    const filtered = listings.filter((listing) => {
      if (filterType === 'city') {
        // Filtrer par ville basé sur les données disponibles
        return listing.title.toLowerCase().includes(filterTerm.toLowerCase()) ||
               listing.description.toLowerCase().includes(filterTerm.toLowerCase());
      } else {
        // Filtrer par type de produit
        return listing.product_type.toLowerCase().includes(filterTerm.toLowerCase());
      }
    });

    setFilteredListings(filtered);
  };

  const clearFilter = () => {
    setFilterTerm('');
    setFilteredListings(listings);
  };


  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.organization_id) {
      toast.error("Veuillez sélectionner une organisation");
      return;
    }

    setLoading(true);
    
    try {
      const listingData = {
        title: formData.title,
        description: formData.description,
        product_type: formData.product_type,
        quantity: parseInt(formData.quantity),
        unit: formData.unit,
        price: parseFloat(formData.price),
        organization_id: formData.organization_id,
        stock_initial: parseInt(formData.stock_initial),
        sale_date: formData.sale_date || undefined,
        images: formData.photos
      };

      await createListing(listingData);
      
      // Reset form
      setFormData({
        title: "",
        description: "",
        product_type: "",
        quantity: "",
        stock_initial: "",
        unit: "",
        price: "",
        organization_id: "",
        availability: true,
        harvest_date: "",
        sale_date: "",
        certification: "",
        location: "",
        photos: []
      });
      
      // Redirect to listings tab
      const params = new URLSearchParams(window.location.search);
      params.set('tab', 'listings');
      window.history.pushState({}, '', `/dashboard?${params.toString()}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
      
      toast.success("Annonce créée avec succès !");
      
    } catch (error: any) {
      console.error('Error creating listing:', error);
      toast.error("Erreur lors de la création de l'annonce");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader showSidebarTrigger />
          <main className="flex-1 p-3 sm:p-4 lg:p-6 bg-muted/5">
            <Tabs value={activeTab} className="space-y-6">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl sm:text-3xl font-bold">
                  <span className="gradient-primary bg-clip-text text-transparent">
                    Dashboard
                  </span>
                </h1>
              </div>

              {/* Vue d'ensemble */}
              <TabsContent value="overview" className="space-y-4 sm:space-y-6">
                {/* Statut d'abonnement pour les éleveurs */}
                {isBreeder() && (
                  <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-secondary/5">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Crown className="h-5 w-5 text-primary" />
                        Statut d'abonnement
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {hasActiveSubscription() ? (
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-green-600">Plan actif : {formatPlanName(subscription?.plan)}</p>
                            <p className="text-sm text-muted-foreground">
                              Expire le : {subscription?.current_period_end 
                                ? new Date(subscription.current_period_end).toLocaleDateString('fr-FR') 
                                : 'N/A'}
                            </p>
                          </div>
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            Actif
                          </Badge>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-orange-600">Aucun abonnement actif</p>
                            <p className="text-sm text-muted-foreground">
                              Souscrivez à un plan pour accéder à toutes les fonctionnalités
                            </p>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              const params = new URLSearchParams(window.location.search);
                              params.set('tab', 'billing');
                              window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                              window.dispatchEvent(new PopStateEvent('popstate'));
                            }}
                          >
                            Voir les plans
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                <OrganizationStatusAlert />
                <TrialStatus />
                
                {/* Demo de synchronisation temps réel */}
                {(isBreeder() || isAdmin()) && (
                  <StockRealtimeDemo />
                )}
                
                {/* Carte d'utilisation des limites */}
                <UsageLimitsCard />
                <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${isBreeder() ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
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

                {/* Section des annonces récentes pour les éleveurs */}
                {isBreeder() && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-semibold">Mes Annonces Récentes</h3>
                      {currentOrganization && userListings.length > 0 && (
                        <Button variant="outline" onClick={() => {
                          const params = new URLSearchParams(window.location.search);
                          params.set('tab', 'listings');
                          window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                          window.dispatchEvent(new PopStateEvent('popstate'));
                        }}>
                          Voir toutes
                        </Button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {userListings.slice(0, 6).map((listing) => (
                        <Card key={listing.id} className="hover:shadow-lg transition-shadow">
                          {/* Image preview */}
                          {listing.images && listing.images.length > 0 && (
                            <div className="relative h-32 overflow-hidden rounded-t-lg">
                              <img
                                src={listing.images[0]}
                                alt={listing.title}
                                className="w-full h-full object-cover"
                              />
                              {listing.images.length > 1 && (
                                <Badge className="absolute top-2 right-2 bg-black/50 text-white">
                                  +{listing.images.length - 1}
                                </Badge>
                              )}
                            </div>
                          )}
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex justify-between items-start">
                              <span className="line-clamp-1">{listing.title}</span>
                              <Badge variant={listing.availability ? "default" : "secondary"} className="ml-2 shrink-0">
                                {listing.availability ? "Active" : "Inactive"}
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                              {listing.description}
                            </p>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span>Type:</span>
                                <span className="font-medium">{listing.product_type}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Quantité:</span>
                                <span className="font-medium">{listing.quantity} {listing.unit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Stock disponible:</span>
                                <span className="font-medium text-green-600">{listing.stock_available || 0} {listing.unit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Prix:</span>
                                <span className="font-medium text-primary">{listing.price} FCFA/{listing.unit}</span>
                              </div>
                              {listing.sale_date && (
                                <div className="flex justify-between">
                                  <span>Vente prévue:</span>
                                  <span className="font-medium">{new Date(listing.sale_date).toLocaleDateString('fr-FR')}</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      
                      {userListings.length === 0 && (
                        <div className="col-span-full">
                          <Card className="border-dashed">
                            <CardContent className="text-center py-12">
                              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                              <h4 className="font-medium mb-2">Aucune annonce créée</h4>
                              <p className="text-sm text-muted-foreground mb-4">
                                Commencez par créer votre première annonce pour attirer des acheteurs
                              </p>
                              {currentOrganization && (
                                <Button onClick={() => {
                                  const params = new URLSearchParams(window.location.search);
                                  params.set('tab', 'create-listing');
                                  window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                                  window.dispatchEvent(new PopStateEvent('popstate'));
                                }}>
                                  <Plus className="h-4 w-4 mr-2" />
                                  Créer ma première annonce
                                </Button>
                              )}
                            </CardContent>
                          </Card>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Section des annonces récentes pour les acheteurs */}
                {!isBreeder() && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-semibold">Annonces Récentes</h3>
                      {listings.length > 0 && (
                        <Button variant="outline" asChild>
                          <a href="/#catalog">
                            Voir toutes
                          </a>
                        </Button>
                      )}
                    </div>

                    {/* Filtre de recherche */}
                    <Card className="p-3 sm:p-4">
                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant={filterType === 'city' ? "default" : "outline"}
                            size="sm"
                            onClick={() => setFilterType('city')}
                            className="flex-1 sm:flex-none"
                          >
                            <MapPin className="h-4 w-4 mr-1 sm:mr-2" />
                            <span className="text-xs sm:text-sm">Par ville</span>
                          </Button>
                          <Button
                            variant={filterType === 'product' ? "default" : "outline"}
                            size="sm"
                            className="flex-1 sm:flex-none"
                            onClick={() => setFilterType('product')}
                          >
                            <Search className="h-4 w-4 mr-1 sm:mr-2" />
                            <span className="text-xs sm:text-sm">Par produit</span>
                          </Button>
                        </div>
                        <div className="flex gap-2 flex-1">
                          <Input
                            placeholder={filterType === 'city' ? "Rechercher par ville (ex: Abidjan)" : "Rechercher un produit (ex: poulet de chair)"}
                            value={filterTerm}
                            onChange={(e) => setFilterTerm(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleFilter()}
                          />
                          <Button onClick={handleFilter} disabled={loading}>
                            <Search className="h-4 w-4" />
                          </Button>
                          {filteredListings.length !== listings.length && (
                            <Button variant="outline" onClick={clearFilter}>
                              Effacer
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {filteredListings.slice(0, 6).map((listing) => (
                        <Card key={listing.id} className="hover:shadow-lg transition-shadow">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex justify-between items-start">
                              <span className="line-clamp-1">{listing.title}</span>
                              <Badge variant={listing.availability ? "default" : "secondary"} className="ml-2 shrink-0">
                                {listing.availability ? "Disponible" : "Indisponible"}
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                              {listing.description}
                            </p>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span>Type:</span>
                                <span className="font-medium">{listing.product_type}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Quantité:</span>
                                <span className="font-medium">{listing.quantity} {listing.unit}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Stock disponible:</span>
                                <span className={`font-medium ${(listing.stock_available || 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {listing.stock_available || 0} {listing.unit}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Prix:</span>
                                <span className="font-medium text-primary">{listing.price} FCFA/{listing.unit}</span>
                              </div>
                              {listing.sale_date && (
                                <div className="flex justify-between">
                                  <span>Vente prévue:</span>
                                  <span className="font-medium">{new Date(listing.sale_date).toLocaleDateString('fr-FR')}</span>
                                </div>
                              )}
                            </div>
                              <div className="mt-3 pt-3 border-t flex gap-2">
                                <Button 
                                  size="sm" 
                                  className="flex-1 gradient-primary text-white" 
                                  disabled={!listing.availability || (listing.stock_available || 0) <= 0}
                                  onClick={() => handleOrder(listing)}
                                >
                                  <ShoppingCart className="h-3 w-3 mr-1" />
                                  {(listing.stock_available || 0) > 0 ? 'Commander' : 'Stock épuisé'}
                                </Button>
                                <Button size="sm" variant="outline" className="flex-1" onClick={() => handleContact(listing)}>
                                  <MessageCircle className="h-3 w-3 mr-1" />
                                  Contacter
                                </Button>
                              </div>
                          </CardContent>
                        </Card>
                      ))}
                      
                      {filteredListings.length === 0 && (
                        <div className="col-span-full">
                          <Card className="border-dashed">
                            <CardContent className="text-center py-12">
                              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                              <h4 className="font-medium mb-2">
                                {listings.length === 0 ? "Aucune annonce disponible" : "Aucun résultat trouvé"}
                              </h4>
                              <p className="text-sm text-muted-foreground mb-4">
                                {listings.length === 0 
                                  ? "Il n'y a actuellement aucune annonce disponible. Revenez plus tard !"
                                  : "Essayez avec d'autres critères de recherche."
                                }
                              </p>
                              {listings.length === 0 ? (
                                <Button variant="outline" asChild>
                                  <a href="/#catalog">
                                    Voir le catalogue
                                  </a>
                                </Button>
                              ) : (
                                <Button variant="outline" onClick={clearFilter}>
                                  Voir toutes les annonces
                                </Button>
                              )}
                            </CardContent>
                          </Card>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* Mes Annonces */}
              <TabsContent value="listings" className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Mes Annonces</h2>
                  {isBreeder() && currentOrganization && (
                    <Button onClick={() => {
                      const params = new URLSearchParams(window.location.search);
                      params.set('tab', 'create-listing');
                      window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                      window.dispatchEvent(new PopStateEvent('popstate'));
                    }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Annonce
                    </Button>
                  )}
                </div>

                <div className="grid gap-4">
                  {userListings.map((listing) => (
                    <Card key={listing.id}>
                      {/* Image gallery for detailed view */}
                      {listing.images && listing.images.length > 0 && (
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <img
                            src={listing.images[0]}
                            alt={listing.title}
                            className="w-full h-full object-cover"
                          />
                          {listing.images.length > 1 && (
                            <div className="absolute bottom-2 right-2 flex gap-1">
                              {listing.images.slice(1, 4).map((image, index) => (
                                <img
                                  key={index}
                                  src={image}
                                  alt={`${listing.title} - Image ${index + 2}`}
                                  className="w-8 h-8 object-cover rounded border-2 border-white"
                                />
                              ))}
                              {listing.images.length > 4 && (
                                <div className="w-8 h-8 bg-black/50 rounded flex items-center justify-center border-2 border-white">
                                  <span className="text-xs text-white">+{listing.images.length - 4}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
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
                          <Button className="mt-4" onClick={() => {
                            const params = new URLSearchParams(window.location.search);
                            params.set('tab', 'create-listing');
                            window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                            window.dispatchEvent(new PopStateEvent('popstate'));
                          }}>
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
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Commandes reçues</h2>
                  <Button
                    onClick={fetchAllOrders}
                    disabled={ordersLoading}
                    variant="outline"
                    size="sm"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {ordersLoading ? "Actualisation..." : "Actualiser"}
                  </Button>
                </div>
                
                <div className="grid gap-4">
                  {sellerOrders.map((order) => {
                    const getStatusColor = (status: string) => {
                      switch (status) {
                        case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
                        case 'accepted': return 'bg-blue-100 text-blue-800 border-blue-200';
                        case 'delivered': return 'bg-purple-100 text-purple-800 border-purple-200';
                        case 'received': return 'bg-green-100 text-green-800 border-green-200';
                        case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
                        default: return 'bg-gray-100 text-gray-800 border-gray-200';
                      }
                    };

                    const getStatusLabel = (status: string) => {
                      switch (status) {
                        case 'pending': return 'En attente';
                        case 'accepted': return 'Acceptée';
                        case 'delivered': return 'Livrée';
                        case 'received': return 'Réceptionnée';
                        case 'cancelled': return 'Annulée';
                        default: return status;
                      }
                    };

                    return (
                      <Card key={order.id} className="hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                          <CardTitle className="flex justify-between items-start gap-4">
                            <div>
                              <span className="text-lg">Commande #{order.id.slice(-8)}</span>
                              <p className="text-sm font-normal text-muted-foreground mt-1">
                                {new Date(order.created_at).toLocaleDateString('fr-FR', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                            <Badge className={`${getStatusColor(order.status)} border`}>
                              {getStatusLabel(order.status)}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Détails de la commande */}
                          <div className="grid gap-3 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Montant total:</span>
                              <span className="font-semibold text-lg text-primary">{order.total_amount} FCFA</span>
                            </div>
                            {order.quantity && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Quantité:</span>
                                <span className="font-medium">{order.quantity} unités</span>
                              </div>
                            )}
                            {order.unit_price && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Prix unitaire:</span>
                                <span className="font-medium">{order.unit_price} FCFA</span>
                              </div>
                            )}
                            {order.delivery_address && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Livraison:</span>
                                <span className="font-medium max-w-[200px] text-right">{order.delivery_address}</span>
                              </div>
                            )}
                            {order.notes && (
                              <div>
                                <span className="text-muted-foreground">Notes:</span>
                                <p className="mt-1 text-sm bg-muted p-2 rounded">{order.notes}</p>
                              </div>
                            )}
                          </div>

                          {/* Dates importantes */}
                          {(order.delivered_at || order.received_at) && (
                            <div className="border-t pt-3 space-y-2 text-xs text-muted-foreground">
                              {order.delivered_at && (
                                <div className="flex justify-between">
                                  <span>Livré le:</span>
                                  <span>{new Date(order.delivered_at).toLocaleDateString('fr-FR')}</span>
                                </div>
                              )}
                              {order.received_at && (
                                <div className="flex justify-between">
                                  <span>Reçu le:</span>
                                  <span>{new Date(order.received_at).toLocaleDateString('fr-FR')}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Actions selon le statut */}
                          <div className="border-t pt-4 flex gap-2 flex-wrap">
                            {order.status === 'pending' && (
                              <>
                                <Button 
                                  size="sm" 
                                  onClick={() => confirmOrder(order.id)}
                                  className="gradient-primary text-white"
                                  disabled={ordersLoading}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Accepter
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  onClick={() => cancelOrder(order.id)}
                                  disabled={ordersLoading}
                                >
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Refuser
                                </Button>
                              </>
                            )}
                            
                            {order.status === 'accepted' && (
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderStatus(order.id, 'delivered')}
                                className="gradient-primary text-white"
                                disabled={ordersLoading}
                              >
                                <Truck className="h-4 w-4 mr-2" />
                                Marquer comme livré
                              </Button>
                            )}

                            {order.status === 'delivered' && (
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="h-4 w-4 mr-2" />
                                En attente de confirmation de réception par le client
                              </div>
                            )}

                            {order.status === 'received' && (
                              <div className="flex items-center text-sm text-green-600">
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Commande terminée avec succès
                              </div>
                            )}

                            {order.status === 'cancelled' && (
                              <div className="flex items-center text-sm text-red-600">
                                <XCircle className="h-4 w-4 mr-2" />
                                Commande annulée
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  
                  {sellerOrders.length === 0 && (
                    <Card className="border-dashed">
                      <CardContent className="text-center py-12">
                        <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h4 className="font-medium mb-2">Aucune commande reçue</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Les commandes que vous recevrez apparaîtront ici. Assurez-vous d'avoir des annonces actives pour recevoir des commandes.
                        </p>
                        <Button variant="outline" onClick={() => {
                          const params = new URLSearchParams(window.location.search);
                          params.set('tab', 'listings');
                          window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                          window.dispatchEvent(new PopStateEvent('popstate'));
                        }}>
                          Voir mes annonces
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Commandes acheteur */}
              <TabsContent value="buyer-orders" className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Mes Commandes</h2>
                  <Button
                    onClick={fetchAllOrders}
                    disabled={ordersLoading}
                    variant="outline"
                    size="sm"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {ordersLoading ? "Actualisation..." : "Actualiser"}
                  </Button>
                </div>
                <div className="grid gap-4">
                  {buyerOrders.map((order) => (
                    <Card key={order.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                          Commande #{order.id.slice(-8)}
                          <Badge 
                            variant={
                              order.status === 'pending' ? 'default' :
                              order.status === 'accepted' ? 'secondary' :
                              order.status === 'delivered' ? 'destructive' :
                              order.status === 'received' ? 'default' :
                              'outline'
                            }
                            className={
                              order.status === 'pending' ? 'bg-yellow-500/10 text-yellow-700 border-yellow-200 hover:bg-yellow-500/20' :
                              order.status === 'accepted' ? 'bg-blue-500/10 text-blue-700 border-blue-200 hover:bg-blue-500/20' :
                              order.status === 'delivered' ? 'bg-orange-500/10 text-orange-700 border-orange-200 hover:bg-orange-500/20' :
                              order.status === 'received' ? 'bg-green-500/10 text-green-700 border-green-200 hover:bg-green-500/20' :
                              order.status === 'cancelled' ? 'bg-red-500/10 text-red-700 border-red-200 hover:bg-red-500/20' :
                              ''
                            }
                          >
                            {order.status === 'pending' ? 'En attente' :
                             order.status === 'accepted' ? 'Acceptée' :
                             order.status === 'delivered' ? 'Livrée' :
                             order.status === 'received' ? 'Reçue' :
                             order.status === 'cancelled' ? 'Annulée' :
                             order.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="font-semibold text-lg">{order.total_amount} FCFA</p>
                            <p className="text-sm text-muted-foreground">Montant total</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {new Date(order.created_at).toLocaleDateString('fr-FR')}
                            </p>
                            <p className="text-sm text-muted-foreground">Date de commande</p>
                          </div>
                        </div>
                        
                        {order.delivery_address && (
                          <div>
                            <p className="text-sm font-medium">Adresse de livraison:</p>
                            <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                          </div>
                        )}
                        
                        {order.notes && (
                          <div>
                            <p className="text-sm font-medium">Notes:</p>
                            <p className="text-sm text-muted-foreground">{order.notes}</p>
                          </div>
                        )}

                        {order.delivered_at && (
                          <div>
                            <p className="text-sm font-medium">Livrée le:</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(order.delivered_at).toLocaleDateString('fr-FR')} à {new Date(order.delivered_at).toLocaleTimeString('fr-FR')}
                            </p>
                          </div>
                        )}

                        {order.received_at && (
                          <div>
                            <p className="text-sm font-medium">Reçue le:</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(order.received_at).toLocaleDateString('fr-FR')} à {new Date(order.received_at).toLocaleTimeString('fr-FR')}
                            </p>
                          </div>
                        )}
                        
                        {order.status === 'delivered' && (
                          <div className="flex gap-2 pt-2 border-t">
                            <Button 
                              onClick={() => updateOrderStatus(order.id, 'received')}
                              className="bg-green-600 hover:bg-green-700 text-white"
                              size="sm"
                            >
                              <Check className="h-4 w-4 mr-2" />
                              Confirmer la réception
                            </Button>
                          </div>
                        )}
                        
                        {order.status === 'received' && (
                          <div className="flex items-center gap-2 pt-2 border-t text-green-600">
                            <Check className="h-4 w-4" />
                            <span className="text-sm font-medium">Commande confirmée reçue</span>
                          </div>
                        )}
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

              {/* Créer une annonce - Réservé aux éleveurs avec organisation */}
              {isBreeder() && currentOrganization && (
                <TabsContent value="create-listing" className="space-y-6">
                  <div className="max-w-2xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center gap-4 mb-8">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          const params = new URLSearchParams(window.location.search);
                          params.set('tab', 'listings');
                          window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                          window.dispatchEvent(new PopStateEvent('popstate'));
                        }}
                        className="shrink-0"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <div>
                        <h1 className="text-3xl font-bold">
                          <span className="gradient-primary bg-clip-text text-transparent">
                            Créer une annonce
                          </span>
                        </h1>
                        <p className="text-muted-foreground">
                          Publiez votre lot de volailles pour attirer des acheteurs
                        </p>
                      </div>
                    </div>

                    {/* Form */}
                    <Card className="gradient-card shadow-medium">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Plus className="h-5 w-5" />
                          Détails de l'annonce
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                          {/* Organization Selection */}
                          <div className="space-y-2">
                            <Label htmlFor="organization">Organisation *</Label>
                            <Select
                              value={formData.organization_id}
                              onValueChange={(value) => handleInputChange("organization_id", value)}
                              required
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Sélectionnez votre organisation" />
                              </SelectTrigger>
                              <SelectContent>
                                {organizations.map((org) => (
                                  <SelectItem key={org.id} value={org.id}>
                                    {org.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Title */}
                          <div className="space-y-2">
                            <Label htmlFor="title">Titre de l'annonce *</Label>
                            <Input
                              id="title"
                              placeholder="Ex: Lot de 150 poulets de chair de qualité"
                              value={formData.title}
                              onChange={(e) => handleInputChange("title", e.target.value)}
                              required
                            />
                          </div>

                          {/* Product Type */}
                          <div className="space-y-2">
                            <Label htmlFor="product_type">Type de produit *</Label>
                            <Select
                              value={formData.product_type}
                              onValueChange={(value) => handleInputChange("product_type", value)}
                              required
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Sélectionnez le type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Poulet de chair">Poulet de chair</SelectItem>
                                <SelectItem value="Pondeuses">Pondeuses</SelectItem>
                                <SelectItem value="Pintades">Pintades</SelectItem>
                                <SelectItem value="Canards">Canards</SelectItem>
                                <SelectItem value="Coqs">Coqs</SelectItem>
                                <SelectItem value="Poussins">Poussins</SelectItem>
                                <SelectItem value="Œufs">Œufs</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Quantity, Stock Initial and Unit */}
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="quantity">Quantité totale *</Label>
                              <Input
                                id="quantity"
                                type="number"
                                min="1"
                                placeholder="150"
                                value={formData.quantity}
                                onChange={(e) => handleInputChange("quantity", e.target.value)}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="stock_initial">Stock initial *</Label>
                              <Input
                                id="stock_initial"
                                type="number"
                                min="1"
                                placeholder="150"
                                value={formData.stock_initial}
                                onChange={(e) => handleInputChange("stock_initial", e.target.value)}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="unit">Unité *</Label>
                              <Select
                                value={formData.unit}
                                onValueChange={(value) => handleInputChange("unit", value)}
                                required
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Unité" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="têtes">Têtes</SelectItem>
                                  <SelectItem value="kg">Kg</SelectItem>
                                  <SelectItem value="unités">Unités</SelectItem>
                                  <SelectItem value="lots">Lots</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {/* Price */}
                          <div className="space-y-2">
                            <Label htmlFor="price">Prix par unité (FCFA) *</Label>
                            <Input
                              id="price"
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="2500"
                              value={formData.price}
                              onChange={(e) => handleInputChange("price", e.target.value)}
                              required
                            />
                          </div>

                          {/* Description */}
                          <div className="space-y-2">
                            <Label htmlFor="description">Description *</Label>
                            <Textarea
                              id="description"
                              placeholder="Décrivez votre lot : âge, poids, alimentation, conditions d'élevage..."
                              value={formData.description}
                              onChange={(e) => handleInputChange("description", e.target.value)}
                              rows={4}
                              required
                            />
                          </div>

                          {/* Location */}
                          <div className="space-y-2">
                            <Label htmlFor="location">Localisation</Label>
                            <Input
                              id="location"
                              placeholder="Ville, région"
                              value={formData.location}
                              onChange={(e) => handleInputChange("location", e.target.value)}
                            />
                          </div>

                          {/* Harvest Date */}
                          <div className="space-y-2">
                            <Label htmlFor="harvest_date">Date de disponibilité</Label>
                            <Input
                              id="harvest_date"
                              type="date"
                              value={formData.harvest_date}
                              onChange={(e) => handleInputChange("harvest_date", e.target.value)}
                            />
                          </div>

                          {/* Sale Date */}
                          <div className="space-y-2">
                            <Label htmlFor="sale_date">Date prévue de vente</Label>
                            <Input
                              id="sale_date"
                              type="date"
                              value={formData.sale_date}
                              onChange={(e) => handleInputChange("sale_date", e.target.value)}
                              placeholder="Date prévue pour la vente de ce lot"
                            />
                          </div>

                          {/* Images Upload */}
                          <div className="space-y-2">
                            <ImageUploader
                              images={formData.photos}
                              onImagesChange={(images) => handleInputChange("photos", images)}
                              maxImages={5}
                              bucketId="listing-images"
                              folder="listings"
                            />
                          </div>

                          {/* Certification */}
                          <div className="space-y-2">
                            <Label htmlFor="certification">Certifications</Label>
                            <Input
                              id="certification"
                              placeholder="Ex: Bio, Label Rouge, fermier..."
                              value={formData.certification}
                              onChange={(e) => handleInputChange("certification", e.target.value)}
                            />
                          </div>

                          {/* Submit Button */}
                          <div className="flex gap-4 pt-6">
                            <Button type="submit" disabled={loading} className="flex-1">
                              {loading ? "Création..." : "Créer l'annonce"}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                const params = new URLSearchParams(window.location.search);
                                params.set('tab', 'listings');
                                window.history.pushState({}, '', `/dashboard?${params.toString()}`);
                                window.dispatchEvent(new PopStateEvent('popstate'));
                              }}
                            >
                              Annuler
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              )}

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
              <OrderModal
                listing={selectedListing}
                isOpen={isOrderModalOpen}
                onClose={closeOrderModal}
              />
            </Tabs>
          </main>
        </div>
      </div>

      {/* Modal de demande d'avis après confirmation de livraison */}
      <ReviewRequestModal
        isOpen={reviewRequestModal.isOpen}
        onClose={closeReviewRequestModal}
        orderId={reviewRequestModal.orderId}
        organizationId={reviewRequestModal.organizationId}
        organizationName={reviewRequestModal.organizationName}
      />

      {/* Assistant IA */}
      <Chatbot />
    </SidebarProvider>
  );
};

export default Dashboard;