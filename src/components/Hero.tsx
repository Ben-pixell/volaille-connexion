import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sprout, Users, ShoppingCart } from "lucide-react";
import heroImage from "@/assets/hero-farm.jpg";

interface HeroProps {
  onOpenAuth: (tab: "breeder" | "buyer") => void;
}

const Hero = ({ onOpenAuth }: HeroProps) => {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="w-full px-6 py-4 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold gradient-primary bg-clip-text text-transparent">
              Arbre de Paix
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => onOpenAuth("buyer")}>Connexion</Button>
            <Button onClick={() => onOpenAuth("breeder")}>Inscription</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          
          {/* Left side - Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                <span className="gradient-hero bg-clip-text text-transparent">
                  Plateforme Arbre de Paix
                </span>
              </h1>
              <h2 className="text-xl md:text-2xl text-muted-foreground font-medium">
                Achetez et vendez vos volailles plus facilement
              </h2>
            </div>

            <p className="text-lg text-muted-foreground leading-relaxed">
              Connectez les éleveurs de volailles aux acheteurs pour sécuriser la vente 
              et éviter les pertes. Une plateforme simple et efficace pour tous.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                className="gradient-primary text-white shadow-medium transition-spring hover:scale-105"
                onClick={() => onOpenAuth("breeder")}
              >
                <Users className="mr-2 h-5 w-5" />
                Je suis éleveur
              </Button>
              <Button 
                size="lg" 
                variant="secondary" 
                className="shadow-medium transition-spring hover:scale-105"
                onClick={() => onOpenAuth("buyer")}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Je suis acheteur
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 pt-8">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">150+</div>
                <div className="text-sm text-muted-foreground">Éleveurs</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary">500+</div>
                <div className="text-sm text-muted-foreground">Acheteurs</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-accent">1200+</div>
                <div className="text-sm text-muted-foreground">Transactions</div>
              </div>
            </div>
          </div>

          {/* Right side - Image */}
          <div className="relative">
            <div className="relative overflow-hidden rounded-3xl shadow-strong">
              <img 
                src={heroImage} 
                alt="Élevage de volailles - Plateforme Arbre de Paix"
                className="w-full h-[500px] object-cover transition-smooth hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </div>
            
            {/* Floating cards */}
            <Card className="absolute -bottom-6 -left-6 p-4 gradient-card shadow-medium">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 gradient-primary rounded-full flex items-center justify-center">
                  <Sprout className="h-6 w-6 text-white" />
                </div>
                <div>
                  <div className="font-semibold">Vente sécurisée</div>
                  <div className="text-sm text-muted-foreground">Contact direct</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;