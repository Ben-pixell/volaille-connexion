import { AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";

const Banner = () => {
  return (
    <div className="bg-red-500/90 text-white py-2 px-4 text-center relative z-50 animate-[slide-in-right_0.6s_ease-out,fade-in_0.6s_ease-out] hover:bg-red-600/90 transition-colors duration-300">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-4">
        <AlertTriangle className="h-4 w-4" />
        <span className="text-sm font-medium">
          Plateforme en cours de construction
        </span>
        <Link 
          to="/reviews-demo"
          className="text-sm font-medium hover:text-primary transition-colors underline"
        >
          Voir les Avis Éleveurs
        </Link>
        <Link 
          to="/create-listing"
          className="text-sm font-medium hover:text-primary transition-colors underline"
        >
          Créer une annonce
        </Link>
      </div>
    </div>
  );
};

export default Banner;