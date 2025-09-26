import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Loader2, User, Phone, Star } from "lucide-react";
import { useSearch } from "@/hooks/useSearch";

const SearchSection = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState<'city' | 'product'>('city');
  const { results, loading, searchByCity, searchByProductType, clearResults } = useSearch();

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    
    if (searchType === 'city') {
      await searchByCity(searchTerm);
    } else {
      await searchByProductType(searchTerm);
    }
  };

  const handleBadgeClick = (term: string, type: 'city' | 'product') => {
    setSearchTerm(term);
    setSearchType(type);
    if (type === 'city') {
      searchByCity(term);
    } else {
      searchByProductType(term);
    }
  };

  return (
    <section className="py-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-primary bg-clip-text text-transparent">
              Trouvez vos volailles
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Recherchez par ville ou par type de produit pour trouver les éleveurs près de chez vous.
          </p>
        </div>

        <Card className="p-6 gradient-card shadow-medium">
          <div className="space-y-6">
            {/* Search Type Toggles */}
            <div className="flex gap-2 justify-center">
              <Button
                variant={searchType === 'city' ? "default" : "outline"}
                size="sm"
                onClick={() => setSearchType('city')}
                className={searchType === 'city' ? "gradient-primary text-white" : ""}
              >
                <MapPin className="h-4 w-4 mr-2" />
                Par ville
              </Button>
              <Button
                variant={searchType === 'product' ? "default" : "outline"}
                size="sm"
                onClick={() => setSearchType('product')}
                className={searchType === 'product' ? "gradient-primary text-white" : ""}
              >
                <Search className="h-4 w-4 mr-2" />
                Par produit
              </Button>
            </div>

            {/* Search Input */}
            <div className="flex gap-3">
              <Input
                placeholder={
                  searchType === 'city' 
                    ? "Rechercher par ville (ex: Abidjan, Yamoussoukro...)" 
                    : "Rechercher un produit (ex: poulet de chair, pondeuses...)"
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1"
              />
              <Button 
                onClick={handleSearch} 
                disabled={loading || !searchTerm.trim()}
                className="gradient-secondary text-white"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Popular Searches */}
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-3">Recherches populaires :</p>
              <div className="flex flex-wrap gap-2 justify-center">
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleBadgeClick("Abidjan", "city")}
                >
                  Abidjan
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleBadgeClick("Poulet de chair", "product")}
                >
                  Poulet de chair
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleBadgeClick("Yamoussoukro", "city")}
                >
                  Yamoussoukro
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleBadgeClick("Pondeuses", "product")}
                >
                  Pondeuses
                </Badge>
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleBadgeClick("Bouaké", "city")}
                >
                  Bouaké
                </Badge>
              </div>
            </div>

            {/* Search Results */}
            {results.length > 0 && (
              <div className="space-y-4 mt-8">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">
                    {results.length} résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
                  </h3>
                  <Button variant="outline" size="sm" onClick={clearResults}>
                    Effacer
                  </Button>
                </div>
                
                <div className="grid gap-4">
                  {results.map((result) => (
                    <Card key={result.organization.id} className="p-4 hover:shadow-lg transition-shadow">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold text-lg mb-2">{result.organization.name}</h4>
                          <p className="text-muted-foreground mb-3">{result.organization.description}</p>
                          
                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-1">
                              <User className="h-4 w-4" />
                              {result.profile.username}
                            </div>
                            <div className="flex items-center gap-1">
                              <Search className="h-4 w-4" />
                              {result.listingsCount} annonce{result.listingsCount > 1 ? 's' : ''}
                            </div>
                          </div>
                        </div>
                        
                        <Button variant="outline" size="sm">
                          Voir les annonces
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
};

export default SearchSection;