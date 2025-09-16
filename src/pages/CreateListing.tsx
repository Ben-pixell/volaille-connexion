import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useListings } from "@/hooks/useListings";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useUserRoles } from "@/hooks/useUserRoles";
import AppHeader from "@/components/AppHeader";

const CreateListing = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { createListing } = useListings();
  const { organizations } = useOrganizations();
  const { isBreeder, loading: rolesLoading } = useUserRoles();
  
  const [formData, setFormData] = useState({
    organization_id: "",
    title: "",
    description: "",
    product_type: "",
    quantity: "",
    price: "",
    unit: ""
  });
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/");
    }
  }, [authLoading, user, navigate]);

  // Debug logging
  console.log('CreateListing Debug:', {
    user: !!user,
    rolesLoading,
    isBreeder: isBreeder(),
    organizations: organizations.length
  });

  // Vérifier si l'utilisateur est un éleveur
  if (!rolesLoading && user && !isBreeder()) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <AppHeader />
      <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto text-center">
            <Card className="gradient-card shadow-medium">
              <CardContent className="p-8">
                <h1 className="text-2xl font-bold mb-4 text-destructive">
                  Accès restreint
                </h1>
                <p className="text-muted-foreground mb-6">
                  Seuls les éleveurs peuvent créer des annonces. 
                  Votre compte est configuré comme acheteur.
                </p>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Pour devenir éleveur, contactez un administrateur ou 
                    inscrivez-vous en tant qu'éleveur.
                  </p>
                  <Button 
                    onClick={() => navigate("/")}
                    className="gradient-primary text-white"
                  >
                    Retour à l'accueil
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await createListing({
        organization_id: formData.organization_id,
        title: formData.title,
        description: formData.description,
        product_type: formData.product_type,
        quantity: parseInt(formData.quantity),
        price: parseFloat(formData.price),
        unit: formData.unit
      });

      if (!error) {
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Erreur lors de la création:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (authLoading || rolesLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">
                <span className="gradient-primary bg-clip-text text-transparent">
                  Créer une annonce
                </span>
              </h1>
              <p className="text-muted-foreground">
                Publiez votre lot de volailles pour attirer des acheteurs
              </p>
            </div>
          </div>

          {/* Form */}
          <Card className="gradient-card shadow-medium">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Détails de l'annonce
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Organization Selection */}
                <div className="space-y-2">
                  <Label htmlFor="organization">Organisation *</Label>
                  <Select
                    value={formData.organization_id}
                    onValueChange={(value) => handleInputChange("organization_id", value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez votre organisation" />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {organizations.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Vous devez d'abord créer une organisation dans votre tableau de bord
                    </p>
                  )}
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Titre de l'annonce *</Label>
                  <Input
                    id="title"
                    placeholder="Ex: Lot de 150 poulets de chair de qualité"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    required
                  />
                </div>

                {/* Product Type */}
                <div className="space-y-2">
                  <Label htmlFor="product_type">Type de produit *</Label>
                  <Select
                    value={formData.product_type}
                    onValueChange={(value) => handleInputChange("product_type", value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez le type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Poulet de chair">Poulet de chair</SelectItem>
                      <SelectItem value="Pondeuses">Pondeuses</SelectItem>
                      <SelectItem value="Pintades">Pintades</SelectItem>
                      <SelectItem value="Canards">Canards</SelectItem>
                      <SelectItem value="Coqs">Coqs</SelectItem>
                      <SelectItem value="Poussins">Poussins</SelectItem>
                      <SelectItem value="Œufs">Œufs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Quantity and Unit */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantité *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      placeholder="150"
                      value={formData.quantity}
                      onChange={(e) => handleInputChange("quantity", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit">Unité *</Label>
                    <Select
                      value={formData.unit}
                      onValueChange={(value) => handleInputChange("unit", value)}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Unité" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="têtes">Têtes</SelectItem>
                        <SelectItem value="kg">Kg</SelectItem>
                        <SelectItem value="unités">Unités</SelectItem>
                        <SelectItem value="lots">Lots</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Price */}
                <div className="space-y-2">
                  <Label htmlFor="price">Prix par unité (FCFA) *</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="2500"
                    value={formData.price}
                    onChange={(e) => handleInputChange("price", e.target.value)}
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Décrivez votre lot : race, âge, alimentation, conditions d'élevage, disponibilité..."
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    className="min-h-[120px]"
                    required
                  />
                </div>

                {/* Submit Button */}
                <div className="flex gap-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(-1)}
                    className="flex-1"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading || organizations.length === 0}
                    className="flex-1 gradient-primary text-white"
                  >
                    {loading ? "Publication..." : "Publier l'annonce"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateListing;