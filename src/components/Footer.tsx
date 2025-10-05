import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";

const Footer = () => {
  return (
    <footer className="bg-primary text-primary-foreground py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          
          {/* Logo & Description */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img src={logo} alt="Logo Easy-Volaille" className="h-12 w-12" />
              <span className="text-2xl font-bold">Easy-Volaille</span>
            </div>
            <p className="text-primary-foreground/80 leading-relaxed">
              La plateforme qui connecte éleveurs de volailles et acheteurs 
              pour des transactions sécurisées et transparentes.
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/20">
                <Facebook className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/20">
                <Instagram className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/20">
                <Linkedin className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-semibold mb-4">Navigation</h3>
            <ul className="space-y-3 text-primary-foreground/80">
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Accueil</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Catalogue</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Devenir éleveur</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Comment ça marche</a></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-semibold mb-4">Support</h3>
            <ul className="space-y-3 text-primary-foreground/80">
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Centre d'aide</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">FAQ</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Conditions d'utilisation</a></li>
              <li><a href="#" className="hover:text-primary-foreground transition-colors">Politique de confidentialité</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-4">Contact</h3>
            <div className="space-y-3 text-primary-foreground/80">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">Ferké, Côte d'Ivoire</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <span className="text-sm">+2250759934543</span>
              </div>
              {/* <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <span className="text-sm">contact@easy-volaille.com</span>
              </div> */}
            </div>
          </div>
        </div>

        <div className="border-t border-primary-foreground/20 mt-8 pt-8 text-center text-primary-foreground/80">
          <p>&copy; 2024 Easy-Volaille. Tous droits réservés. Plateforme développée avec ❤️ pour l'agriculture ivoirienne.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;