import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Sprout, Users, ShoppingCart, Search, Star, MapPin, Phone } from 'lucide-react';
import AuthModal from '@/components/AuthModal';
import { useListings } from '@/hooks/useListings';
import { useSearch } from '@/hooks/useSearch';
import { useAuth } from '@/hooks/useAuth';

const Home = () => {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"breeder" | "buyer">("breeder");
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'city' | 'product'>('city');
  
  const { listings } = useListings();
  const { results, loading, searchByCity, searchByProductType, clearResults } = useSearch();
  const { user, loading: authLoading } = useAuth();

  // Redirection automatique vers le dashboard si l'utilisateur est connecté
  useEffect(() => {
    if (!authLoading && user) {
      window.location.href = '/dashboard';
    }
  }, [user, authLoading]);

  const handleSearch = () => {
    if (!searchTerm.trim()) return;
    
    if (searchType === 'city') {
      searchByCity(searchTerm);
    } else {
      searchByProductType(searchTerm);
    }
  };

  const handleOpenAuth = (tab: "breeder" | "buyer") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Sprout className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold gradient-primary bg-clip-text text-transparent">
              Easy-Volaille
            </span>
          </div>
          <div className="flex items-center gap-4">
            {!authLoading && !user && (
              <>
                <Button variant="outline" onClick={() => handleOpenAuth("buyer")}>
                  Se connecter
                </Button>
                <Button onClick={() => handleOpenAuth("breeder")}>
                  Commencer
                </Button>
              </>
            )}
            {user && (
              <Button onClick={() => window.location.href = '/dashboard'}>
                Dashboard
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            La marketplace #1 pour la{' '}
            <span className="gradient-primary bg-clip-text text-transparent">
              volaille en Côte d'Ivoire
            </span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Connectez éleveurs et acheteurs pour un commerce transparent et efficace. 
            Trouvez les meilleurs produits près de chez vous.
          </p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto mb-8">
            <Card className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex gap-2">
                  <Button
                    variant={searchType === 'city' ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSearchType('city')}
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    Par ville
                  </Button>
                  <Button
                    variant={searchType === 'product' ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSearchType('product')}
                  >
                    <Search className="h-4 w-4 mr-2" />
                    Par produit
                  </Button>
                </div>
                <div className="flex gap-2 flex-1">
                  <Input
                    placeholder={searchType === 'city' ? "Rechercher par ville (ex: Abidjan)" : "Rechercher un produit (ex: poulet de chair)"}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button onClick={handleSearch} disabled={loading}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Button size="lg" onClick={() => handleOpenAuth("breeder")} className="gradient-primary text-white">
              <Users className="h-5 w-5 mr-2" />
              Je suis éleveur
            </Button>
            <Button size="lg" variant="outline" onClick={() => handleOpenAuth("buyer")}>
              <ShoppingCart className="h-5 w-5 mr-2" />
              Je suis acheteur
            </Button>
          </div>
        </div>
      </section>

      {/* Search Results */}
      {results.length > 0 && (
        <section className="py-12 px-4">
          <div className="container mx-auto">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-bold">Résultats de recherche</h2>
              <Button variant="outline" onClick={clearResults}>
                Effacer
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((result, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex justify-between items-start">
                      {result.organization.name}
                      <Badge>{result.listingsCount} annonces</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{result.profile.city}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{result.profile.full_name}</span>
                      </div>
                      {result.organization.description && (
                        <p className="text-sm text-muted-foreground">
                          {result.organization.description}
                        </p>
                      )}
                    </div>
                    <Button className="w-full mt-4" variant="outline">
                      Voir les annonces
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Listings */}
      <section className="py-12 px-4 bg-muted/30">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Annonces récentes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.slice(0, 6).map((listing) => (
              <Card key={listing.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle>{listing.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Badge variant="outline">{listing.product_type}</Badge>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {listing.description}
                    </p>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-lg">
                        {listing.price} FCFA/{listing.unit}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {listing.quantity} {listing.unit}
                      </span>
                    </div>
                    <Button className="w-full" variant="outline">
                      Contacter l'éleveur
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Pourquoi choisir Easy-Volaille ?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Réseau d'éleveurs qualifiés</h3>
              <p className="text-muted-foreground">
                Accédez à un réseau d'éleveurs vérifiés et professionnels partout en Côte d'Ivoire.
              </p>
            </Card>
            
            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Commandes simplifiées</h3>
              <p className="text-muted-foreground">
                Passez vos commandes en ligne et suivez leur statut en temps réel.
              </p>
            </Card>
            
            <Card className="text-center p-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Qualité garantie</h3>
              <p className="text-muted-foreground">
                Tous nos éleveurs sont vérifiés pour vous garantir la meilleure qualité.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-primary text-primary-foreground">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Prêt à commencer ?</h2>
          <p className="text-xl mb-8 opacity-90">
            Rejoignez des centaines d'éleveurs et acheteurs qui font confiance à Easy-Volaille
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" onClick={() => handleOpenAuth("breeder")}>
              <Users className="h-5 w-5 mr-2" />
              Devenir éleveur partenaire
            </Button>
            <Button size="lg" variant="outline" onClick={() => handleOpenAuth("buyer")} className="text-primary border-primary-foreground hover:bg-primary-foreground">
              <ShoppingCart className="h-5 w-5 mr-2" />
              Commencer mes achats
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t py-12 px-4">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Sprout className="h-6 w-6 text-primary" />
                <span className="font-bold text-lg">Easy-Volaille</span>
              </div>
              <p className="text-muted-foreground">
                La plateforme de référence pour le commerce de volaille en Côte d'Ivoire.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Produits</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li>Poulets de chair</li>
                <li>Pondeuses</li>
                <li>Pintades</li>
                <li>Canards</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li>Centre d'aide</li>
                <li>Contact</li>
                <li>FAQ</li>
                <li>Guide d'utilisation</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <div className="space-y-2 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  <span>+225 XX XX XX XX</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>Abidjan, Côte d'Ivoire</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t mt-8 pt-8 text-center text-muted-foreground">
            <p>&copy; 2024 Easy-Volaille. Tous droits réservés.</p>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultTab={authModalTab}
      />
    </div>
  );
};

export default Home;