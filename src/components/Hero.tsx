import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sprout, Users, ShoppingCart, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-farm.jpg";

interface HeroProps {
  onOpenAuth: (tab: "breeder" | "buyer") => void;
}

const Hero = ({ onOpenAuth }: HeroProps) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleDashboard = () => {
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="w-full px-4 py-4 bg-background/80 backdrop-blur-sm border-b border-border sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sprout className="h-6 w-6 text-primary sm:h-8 sm:w-8" />
            <span className="text-lg font-bold gradient-primary bg-clip-text text-transparent sm:text-2xl">
              Easy-Volaille
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate("/catalog")} className="text-xs sm:text-sm">
                  Lots Disponibles
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDashboard} className="text-xs sm:text-sm">
                  Dashboard
                </Button>
                <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-xs sm:text-sm">
                  <LogOut className="h-4 w-4 mr-1" />
                  Déconnexion
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => onOpenAuth("buyer")} className="text-xs sm:text-sm">
                  Connexion
                </Button>
                <Button size="sm" onClick={() => onOpenAuth("breeder")} className="text-xs sm:text-sm">
                  Inscription
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          
          {/* Left side - Content */}
          <div className="space-y-8">
            <div className="space-y-4 text-center lg:text-left">
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                <span className="gradient-hero bg-clip-text text-transparent">
                  Easy-Volaille
                </span>
              </h1>
              <h2 className="text-lg sm:text-xl md:text-2xl text-muted-foreground font-medium">
                Achetez et vendez vos volailles plus facilement
              </h2>
            </div>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed text-center lg:text-left">
              Connectez les éleveurs de volailles aux acheteurs pour sécuriser la vente 
              et éviter les pertes. Une plateforme simple et efficace pour tous.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start">
              <Button 
                size="lg" 
                className="gradient-primary text-white shadow-medium transition-spring hover:scale-105 w-full sm:w-auto"
                onClick={() => onOpenAuth("breeder")}
              >
                <Users className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Je suis éleveur
              </Button>
              <Button 
                size="lg" 
                variant="secondary" 
                className="shadow-medium transition-spring hover:scale-105 w-full sm:w-auto"
                onClick={() => onOpenAuth("buyer")}
              >
                <ShoppingCart className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Je suis acheteur
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-6 sm:pt-8 justify-center lg:justify-start">
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-primary">150+</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Éleveurs</div>
              </div>
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-secondary">500+</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Acheteurs</div>
              </div>
              <div className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-accent">1200+</div>
                <div className="text-xs sm:text-sm text-muted-foreground">Transactions</div>
              </div>
            </div>
          </div>

          {/* Right side - Image */}
          <div className="relative order-first lg:order-last">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-strong">
              <img 
                src={heroImage} 
                alt="Élevage de volailles - Easy-Volaille"
                className="w-full h-[300px] sm:h-[400px] lg:h-[500px] object-cover transition-smooth hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </div>
            
            {/* Floating cards */}
            <Card className="absolute -bottom-4 -left-4 sm:-bottom-6 sm:-left-6 p-3 sm:p-4 gradient-card shadow-medium">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 gradient-primary rounded-full flex items-center justify-center">
                  <Sprout className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-sm sm:text-base">Vente sécurisée</div>
                  <div className="text-xs sm:text-sm text-muted-foreground">Contact direct</div>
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