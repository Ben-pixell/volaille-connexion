import { useState, useEffect } from 'react';
import { ReviewsSection } from "@/components/ReviewsSection";
import { ReviewReminderTester } from "@/components/ReviewReminderTester";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Lock, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { useAuth } from '@/hooks/useAuth';
import { usePublicOrganizations } from '@/hooks/usePublicOrganizations';

export default function Reviews() {
  const { user } = useAuth();
  const { organizations, loading } = usePublicOrganizations();
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');

  // Sélectionner la première organisation par défaut quand elles sont chargées
  useEffect(() => {
    if (organizations.length > 0 && !selectedOrgId) {
      setSelectedOrgId(organizations[0].id);
    }
  }, [organizations, selectedOrgId]);

  const selectedOrg = organizations.find(org => org.id === selectedOrgId);

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto text-center">
            <Card>
              <CardContent className="py-8">
                <p className="text-muted-foreground">
                  Vous devez être connecté pour laisser des avis.
                </p>
                <Link to="/">
                  <Button className="mt-4">
                    Se connecter
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link to="/dashboard">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Retour au dashboard
            </Button>
          </Link>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          {/* En-tête de la page */}
          <Card>
            <CardHeader>
              <CardTitle className="text-3xl">
                Évaluer un Éleveur
              </CardTitle>
              <p className="text-lg text-muted-foreground">
                Partagez votre expérience et aidez la communauté en laissant un avis
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">
                    Choisissez l'éleveur à évaluer :
                  </label>
                  <Select 
                    value={selectedOrgId} 
                    onValueChange={setSelectedOrgId}
                    disabled={loading || organizations.length === 0}
                  >
                    <SelectTrigger className="w-full mt-2">
                      <SelectValue placeholder="Sélectionnez une organisation..." />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          <div className="flex items-center gap-2 w-full">
                            <div className="flex flex-col items-start flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{org.name}</span>
                                {user && org.canReview ? (
                                  <span title="Vous pouvez évaluer cette organisation">
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                  </span>
                                ) : user ? (
                                  <span title="Vous devez avoir effectué une commande pour évaluer">
                                    <Lock className="h-4 w-4 text-muted-foreground" />
                                  </span>
                                ) : null}
                              </div>
                              {org.description && (
                                <span className="text-xs text-muted-foreground truncate max-w-[300px]">
                                  {org.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {loading && (
                  <div className="text-center text-muted-foreground">
                    Chargement des éleveurs...
                  </div>
                )}

                {!loading && organizations.length === 0 && (
                  <div className="text-center text-muted-foreground">
                    Aucun éleveur disponible pour le moment.
                  </div>
                )}

                {user && selectedOrg && (
                  <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                    {selectedOrg.canReview ? (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">
                          Vous pouvez évaluer cette organisation
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Lock className="h-4 w-4" />
                        <span className="text-sm">
                          Pour évaluer cette organisation, vous devez d'abord effectuer une commande et la recevoir
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {selectedOrg && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                {/* Section principale des avis */}
                <ReviewsSection
                  organizationId={selectedOrg.id}
                  organizationName={selectedOrg.name}
                  canUserReview={selectedOrg.canReview}
                />
              </div>

              <div className="space-y-6">
                <ReviewReminderTester />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}