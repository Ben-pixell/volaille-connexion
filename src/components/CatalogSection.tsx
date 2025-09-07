import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, MessageCircle, Heart, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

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
  }
];

const CatalogSection = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check current user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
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
        <div className="flex flex-wrap gap-4 justify-center mb-8">
          <Button variant="outline" size="sm">Tous les types</Button>
          <Button variant="outline" size="sm">Poulets de chair</Button>
          <Button variant="outline" size="sm">Pondeuses</Button>
          <Button variant="outline" size="sm">Pintades</Button>
          <Button variant="outline" size="sm">Canards</Button>
        </div>

        {/* Lots Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockLots.map((lot) => (
            <Card key={lot.id} className="gradient-card shadow-medium transition-spring hover:scale-[1.02] hover:shadow-strong">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg">{lot.breederName}</h3>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span className="text-sm">{lot.location}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                    <Heart className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between">
                    <Badge variant={lot.isAvailable ? "default" : "secondary"}>
                      {lot.poultryType}
                    </Badge>
                    <Badge variant={lot.isAvailable ? "default" : "outline"}>
                      {lot.isAvailable ? "Disponible" : "Vendu"}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Quantité:</span>
                      <div className="font-medium">{lot.quantity} têtes</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Prix indicatif:</span>
                      <div className="font-medium text-primary">{lot.indicativePrice}</div>
                    </div>
                  </div>

                  <div>
                    <span className="text-muted-foreground text-sm">Date prévue:</span>
                    <div className="font-medium">{lot.saleDate}</div>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="p-6 pt-0 flex gap-2">
                <Button 
                  className="flex-1 gradient-secondary text-white"
                  onClick={() => window.open(`https://wa.me/${lot.phone.replace(/\D/g, '')}`, '_blank')}
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  WhatsApp
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => window.open(`tel:${lot.phone}`, '_self')}
                >
                  <Phone className="mr-2 h-4 w-4" />
                  Appeler
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button size="lg" variant="outline" className="transition-spring hover:scale-105">
            Voir plus de lots
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CatalogSection;