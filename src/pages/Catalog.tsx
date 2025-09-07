import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sprout, LogOut } from "lucide-react";
import CatalogSection from "@/components/CatalogSection";
import Footer from "@/components/Footer";
import Chatbot from "@/components/Chatbot";

const Catalog = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleDashboard = () => {
    navigate("/dashboard");
  };

  const handleHome = () => {
    navigate("/");
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="w-full px-4 py-4 bg-background/80 backdrop-blur-sm border-b border-border sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleHome}>
            <Sprout className="h-6 w-6 text-primary sm:h-8 sm:w-8" />
            <span className="text-lg font-bold gradient-primary bg-clip-text text-transparent sm:text-2xl">
              Easy-Volaille
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="sm" onClick={handleDashboard} className="text-xs sm:text-sm">
              Dashboard
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-xs sm:text-sm">
              <LogOut className="h-4 w-4 mr-1" />
              Déconnexion
            </Button>
          </div>
        </div>
      </nav>

      {/* Page Content */}
      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold mb-4">
              <span className="gradient-hero bg-clip-text text-transparent">
                Lots Disponibles
              </span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Découvrez tous les lots de volailles disponibles à la vente
            </p>
          </div>
        </div>
        
        <CatalogSection />
      </div>

      <Footer />
      <Chatbot />
    </div>
  );
};

export default Catalog;