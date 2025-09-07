import { Card } from "@/components/ui/card";
import { Users, Store, HandHeart, TrendingUp } from "lucide-react";

const stats = [
  {
    icon: Users,
    number: "150+",
    label: "Éleveurs partenaires",
    description: "Éleveurs vérifiés et qualifiés",
    color: "text-primary"
  },
  {
    icon: Store,
    number: "500+",
    label: "Acheteurs actifs",
    description: "Particuliers et professionnels",
    color: "text-secondary"
  },
  {
    icon: HandHeart,
    number: "1,200+",
    label: "Transactions réussies",
    description: "Échanges sécurisés et satisfaisants",
    color: "text-accent"
  },
  {
    icon: TrendingUp,
    number: "95%",
    label: "Taux de satisfaction",
    description: "Clients satisfaits de nos services",
    color: "text-primary"
  }
];

const StatsSection = () => {
  return (
    <section className="py-16 px-4 sm:px-6 bg-muted/30">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-primary bg-clip-text text-transparent">
              Easy-Volaille
            </span>{" "}
            en chiffres
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Notre plateforme grandit chaque jour grâce à la confiance de nos utilisateurs 
            et l'engagement de notre communauté.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <Card 
                key={index} 
                className="p-8 gradient-card shadow-medium text-center transition-spring hover:scale-[1.05] hover:shadow-strong group"
              >
                <div className="mb-6">
                  <IconComponent className={`h-12 w-12 mx-auto mb-4 ${stat.color} group-hover:scale-110 transition-spring`} />
                  <div className={`text-4xl md:text-5xl font-bold ${stat.color} mb-2`}>
                    {stat.number}
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    {stat.label}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {stat.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;