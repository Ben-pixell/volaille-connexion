import { Card } from "@/components/ui/card";
import { Shield, MessageCircle, MapPin, Clock, Users, TrendingUp } from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "Transactions sécurisées",
    description: "Système de vérification des éleveurs et protection des acheteurs pour des transactions en toute confiance.",
    gradient: "gradient-primary"
  },
  {
    icon: MessageCircle,
    title: "Contact direct",
    description: "Communiquez directement avec les éleveurs via WhatsApp ou téléphone pour négocier vos commandes.",
    gradient: "gradient-secondary"
  },
  {
    icon: MapPin,
    title: "Géolocalisation",
    description: "Trouvez les éleveurs les plus proches de votre localisation pour réduire les coûts de transport.",
    gradient: "gradient-hero"
  },
  {
    icon: Clock,
    title: "Disponibilité temps réel",
    description: "Information en temps réel sur la disponibilité des lots et les dates de vente prévues.",
    gradient: "gradient-primary"
  },
  {
    icon: Users,
    title: "Communauté active",
    description: "Rejoignez une communauté d'éleveurs et d'acheteurs passionnés par l'aviculture en Côte d'Ivoire.",
    gradient: "gradient-secondary"
  },
  {
    icon: TrendingUp,
    title: "Suivi des prix",
    description: "Suivez l'évolution des prix du marché pour optimiser vos achats et ventes de volailles.",
    gradient: "gradient-hero"
  }
];

const FeaturesSection = () => {
  return (
    <section className="py-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Pourquoi choisir{" "}
            <span className="gradient-primary bg-clip-text text-transparent">
              Easy-Volaille
            </span>
            ?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Une plateforme moderne conçue pour simplifier le commerce de volaille 
            en Côte d'Ivoire et connecter tous les acteurs de la filière.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Card 
                key={index} 
                className="p-8 gradient-card shadow-medium transition-spring hover:scale-[1.02] hover:shadow-strong text-center group"
              >
                <div className={`w-16 h-16 mx-auto mb-6 ${feature.gradient} rounded-2xl flex items-center justify-center shadow-medium group-hover:scale-110 transition-spring`}>
                  <IconComponent className="h-8 w-8 text-white" />
                </div>
                
                <h3 className="text-xl font-semibold mb-4 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;