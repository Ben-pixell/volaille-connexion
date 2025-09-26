import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, MessageCircle, Heart, Lock, ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useListings } from "@/hooks/useListings";
import { useMessaging } from "@/hooks/useMessaging";
import { OrderModal } from "@/components/OrderModal";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import type { Tables } from "@/integrations/supabase/types";

interface PoultryLot {
  id: string;
  breederName: string;
  location: string;
  poultryType: string;
  quantity: number;
  indicativePrice: string;
  saleDate: string;
  image: string;
  phone: string;
  isAvailable: boolean;
}

const mockLots: PoultryLot[] = [
  {
    id: "1",
    breederName: "Élevage Akwaba",
    location: "Abidjan, Cocody",
    poultryType: "Poulet de chair",
    quantity: 150,
    indicativePrice: "2500 FCFA/kg",
    saleDate: "15 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 05 123 4567",
    isAvailable: true
  },
  {
    id: "2",
    breederName: "Ferme Baoule",
    location: "Yamoussoukro, Centre",
    poultryType: "Pondeuses",
    quantity: 80,
    indicativePrice: "3000 FCFA/unité",
    saleDate: "20 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 01 987 6543",
    isAvailable: true
  },
  {
    id: "3",
    breederName: "Ferme Agni",
    location: "Bouaké, Centre",
    poultryType: "Pintades",
    quantity: 45,
    indicativePrice: "4500 FCFA/kg",
    saleDate: "25 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 07 456 7890",
    isAvailable: false
  },
  {
    id: "4",
    breederName: "Aviculture Moderne",
    location: "San-Pédro, Sud-Ouest",
    poultryType: "Poulet de chair",
    quantity: 200,
    indicativePrice: "2400 FCFA/kg",
    saleDate: "18 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 02 345 6789",
    isAvailable: true
  },
  {
    id: "5",
    breederName: "Ferme du Lac",
    location: "Grand-Bassam, Sud-Comoé",
    poultryType: "Canards",
    quantity: 60,
    indicativePrice: "3500 FCFA/kg",
    saleDate: "22 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 03 567 8901",
    isAvailable: true
  },
  {
    id: "6",
    breederName: "Élevage Sassandra",
    location: "Sassandra, Bas-Sassandra",
    poultryType: "Pondeuses",
    quantity: 120,
    indicativePrice: "2800 FCFA/unité",
    saleDate: "28 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 04 678 9012",
    isAvailable: true
  },
  {
    id: "7",
    breederName: "Ferme Bio Ivoirienne",
    location: "Daloa, Haut-Sassandra",
    poultryType: "Poulet de chair",
    quantity: 95,
    indicativePrice: "2700 FCFA/kg",
    saleDate: "30 Sept 2024",
    image: "/placeholder.svg",
    phone: "+225 06 789 0123",
    isAvailable: true
  },
  {
    id: "8",
    breederName: "Aviculture de l'Est",
    location: "Abengourou, Indénié-Djuablin",
    poultryType: "Pintades",
    quantity: 70,
    indicativePrice: "4200 FCFA/kg",
    saleDate: "02 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 08 901 2345",
    isAvailable: true
  },
  {
    id: "9",
    breederName: "Ferme Espoir",
    location: "Korhogo, Poro",
    poultryType: "Pondeuses",
    quantity: 110,
    indicativePrice: "2900 FCFA/unité",
    saleDate: "05 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 09 012 3456",
    isAvailable: true
  },
  {
    id: "10",
    breederName: "Élevage des Montagnes",
    location: "Man, Tonkpi",
    poultryType: "Poulet de chair",
    quantity: 130,
    indicativePrice: "2600 FCFA/kg",
    saleDate: "08 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 07 123 4567",
    isAvailable: true
  },
  {
    id: "11",
    breederName: "Ferme Lagune",
    location: "Jacqueville, Grands-Ponts",
    poultryType: "Canards",
    quantity: 85,
    indicativePrice: "3300 FCFA/kg",
    saleDate: "12 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 01 234 5678",
    isAvailable: true
  },
  {
    id: "12",
    breederName: "Aviculture Zenith",
    location: "Bondoukou, Gontougo",
    poultryType: "Pintades",
    quantity: 55,
    indicativePrice: "4400 FCFA/kg",
    saleDate: "15 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 05 345 6789",
    isAvailable: false
  },
  {
    id: "13",
    breederName: "Ferme de la Vallée",
    location: "Divo, Lôh-Djiboua",
    poultryType: "Pondeuses",
    quantity: 90,
    indicativePrice: "2750 FCFA/unité",
    saleDate: "18 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 02 456 7890",
    isAvailable: true
  },
  {
    id: "14",
    breederName: "Élevage Premium",
    location: "Aboisso, Sud-Comoé",
    poultryType: "Poulet de chair",
    quantity: 175,
    indicativePrice: "2550 FCFA/kg",
    saleDate: "20 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 03 567 8901",
    isAvailable: true
  },
  {
    id: "15",
    breederName: "Ferme du Soleil",
    location: "Séguéla, Worodougou",
    poultryType: "Canards",
    quantity: 40,
    indicativePrice: "3600 FCFA/kg",
    saleDate: "25 Oct 2024",
    image: "/placeholder.svg",
    phone: "+225 04 678 9012",
    isAvailable: true
  }
];

const CatalogSection = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState<Tables<'listings'> | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const { listings, loading: listingsLoading } = useListings();
  const { startConversation } = useMessaging();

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

  useEffect(() => {
    // Check current user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setAuthLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setAuthLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <section className="py-12 px-4 bg-muted/30 sm:py-16 sm:px-6">
        <div className="max-w-6xl mx-auto text-center">
          <div className="animate-pulse">Chargement...</div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="py-12 px-4 bg-muted/30 sm:py-16 sm:px-6">
        <div className="max-w-6xl mx-auto text-center">
          <div className="mb-8">
            <Lock className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="gradient-primary bg-clip-text text-transparent">
                Accès restreint
              </span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
              Vous devez être connecté pour accéder aux lots de volailles disponibles.
            </p>
            <Button 
              size="lg" 
              className="gradient-primary text-white"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              Se connecter
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 px-4 bg-muted/30 sm:py-16 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-primary bg-clip-text text-transparent">
              Lots disponibles
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Découvrez les lots de volailles disponibles près de chez vous. 
            Contactez directement les éleveurs pour vos commandes.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 sm:gap-4 justify-center mb-6 sm:mb-8">
          <Button variant="outline" size="sm" className="text-xs sm:text-sm">Tous les types</Button>
          <Button variant="outline" size="sm" className="text-xs sm:text-sm">Poulets de chair</Button>
          <Button variant="outline" size="sm" className="text-xs sm:text-sm">Pondeuses</Button>
          <Button variant="outline" size="sm" className="text-xs sm:text-sm">Pintades</Button>
          <Button variant="outline" size="sm" className="text-xs sm:text-sm">Canards</Button>
        </div>

        {/* Lots Grid */}
        {listingsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded mb-2"></div>
                  <div className="h-3 bg-muted rounded mb-4 w-2/3"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg mb-4">
              Aucun lot disponible pour le moment
            </p>
            <p className="text-sm text-muted-foreground">
              Les éleveurs n'ont pas encore publié de lots. Revenez plus tard !
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {listings.map((listing) => (
              <Card key={listing.id} className="gradient-card shadow-medium transition-spring hover:scale-[1.02] hover:shadow-strong">
                <CardContent className="p-4 sm:p-6">
                  {/* Image gallery */}
                  {listing.images && listing.images.length > 0 && (
                    <div className="mb-4">
                      <img
                        src={listing.images[0]}
                        alt={listing.title}
                        className="w-full h-48 object-cover rounded-md"
                      />
                      {listing.images.length > 1 && (
                        <div className="flex gap-2 mt-2 overflow-x-auto">
                          {listing.images.slice(1, 4).map((image, index) => (
                            <img
                              key={index}
                              src={image}
                              alt={`${listing.title} - Image ${index + 2}`}
                              className="w-16 h-16 object-cover rounded-md flex-shrink-0"
                            />
                          ))}
                          {listing.images.length > 4 && (
                            <div className="w-16 h-16 bg-muted rounded-md flex items-center justify-center flex-shrink-0">
                              <span className="text-xs text-muted-foreground">+{listing.images.length - 4}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between mb-3 sm:mb-4">
                    <div className="min-w-0 flex-1 mr-2">
                      <h3 className="font-semibold text-base sm:text-lg truncate">{listing.title}</h3>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span className="text-xs sm:text-sm">Côte d'Ivoire</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                      <Heart className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                    <div className="flex items-center justify-between">
                      <Badge variant={listing.availability ? "default" : "secondary"}>
                        {listing.product_type}
                      </Badge>
                      <Badge variant={listing.availability ? "default" : "outline"}>
                        {listing.availability ? "Disponible" : "Indisponible"}
                      </Badge>
                    </div>
                    
                     <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 sm:gap-4 text-xs sm:text-sm">
                      <div>
                        <span className="text-muted-foreground">Quantité:</span>
                        <div className="font-medium">{listing.quantity} {listing.unit}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Stock disponible:</span>
                        <div className={`font-medium ${(listing.stock_available || 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {listing.stock_available || 0} {listing.unit}
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Prix:</span>
                        <div className="font-medium text-primary">{listing.price} FCFA/{listing.unit}</div>
                      </div>
                      {listing.sale_date && (
                        <div>
                          <span className="text-muted-foreground">Vente prévue:</span>
                          <div className="font-medium">{new Date(listing.sale_date).toLocaleDateString('fr-FR')}</div>
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="text-muted-foreground text-sm">Description:</span>
                      <div className="font-medium text-sm">{listing.description}</div>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-4 sm:p-6 pt-0 flex flex-col xs:flex-row gap-2">
                  <Button 
                    onClick={() => handleOrder(listing)}
                    className="flex-1 gradient-primary text-white text-xs sm:text-sm"
                    disabled={!listing.availability || (listing.stock_available || 0) <= 0}
                  >
                    <ShoppingCart className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    {(listing.stock_available || 0) > 0 ? 'Commander' : 'Stock épuisé'}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="flex-1 text-xs sm:text-sm"
                    onClick={() => handleContact(listing)}
                    disabled={!user}
                  >
                    <MessageCircle className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    Contacter
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        <div className="text-center mt-12">
          <Button size="lg" variant="outline" className="transition-spring hover:scale-105">
            Voir plus de lots
          </Button>
        </div>
      </div>

      <OrderModal
        listing={selectedListing}
        isOpen={isOrderModalOpen}
        onClose={closeOrderModal}
      />
    </section>
  );
};

export default CatalogSection;