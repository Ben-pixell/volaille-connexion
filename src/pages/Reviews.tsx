import { useState, useEffect } from 'react';
import { ReviewsSection } from "@/components/ReviewsSection";
import { ReviewReminderTester } from "@/components/ReviewReminderTester";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Organization = Tables<'organizations'>;

export default function Reviews() {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Charger toutes les organisations publiques
  useEffect(() => {
    const fetchAllOrganizations = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('organizations')
          .select('*')
          .order('name');

        if (error) throw error;
        
        setOrganizations(data || []);
        
        // Sélectionner la première organisation par défaut
        if (data && data.length > 0) {
          setSelectedOrgId(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching organizations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllOrganizations();
  }, []);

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
                          <div className="flex flex-col items-start">
                            <span className="font-medium">{org.name}</span>
                            {org.description && (
                              <span className="text-xs text-muted-foreground truncate max-w-[300px]">
                                {org.description}
                              </span>
                            )}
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