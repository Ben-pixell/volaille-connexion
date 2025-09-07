import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Loader2 } from "lucide-react";

const SearchSection = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState<'city' | 'product'>('city');
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    
    setLoading(true);
    // Simulate search delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(false);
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
                <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  Abidjan
                </Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  Poulet de chair
                </Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  Yamoussoukro
                </Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  Pondeuses
                </Badge>
                <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  Bouaké
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
};

export default SearchSection;