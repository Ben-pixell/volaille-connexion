import { ReviewsSection } from "@/components/ReviewsSection";
import { ReviewReminderTester } from "@/components/ReviewReminderTester";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import AppHeader from "@/components/AppHeader";

export default function ReviewsDemo() {
  // ID d'une organisation de test - remplacer par une vraie organisation
  const testOrganizationId = "33333333-3333-3333-3333-333333333333";
  const testOrganizationName = "Ferme Test SARL";

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link to="/">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Retour à l'accueil
            </Button>
          </Link>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          {/* En-tête de la page */}
          <Card>
            <CardHeader>
              <CardTitle className="text-3xl">
                Système d'Évaluations et Avis
              </CardTitle>
              <p className="text-lg text-muted-foreground">
                Démonstration complète du système d'avis sur les éleveurs
              </p>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <h3>Fonctionnalités implémentées :</h3>
                <ul>
                  <li>✅ Notation par étoiles (1-5) avec critères détaillés</li>
                  <li>✅ Commentaires et titres d'avis</li>
                  <li>✅ Avis vérifiés basés sur les commandes</li>
                  <li>✅ Statistiques et distribution des notes</li>
                  <li>✅ Votes utiles sur les avis</li>
                  <li>✅ Protection contre l'auto-évaluation</li>
                  <li>✅ Interface responsive et intuitive</li>
                  <li>✅ Relances automatiques par notification et email</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              {/* Section principale des avis */}
              <ReviewsSection
                organizationId={testOrganizationId}
                organizationName={testOrganizationName}
              />
            </div>

            <div className="space-y-6">
              <ReviewReminderTester />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}