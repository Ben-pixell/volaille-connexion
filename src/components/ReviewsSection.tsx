import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReviewForm } from "./ReviewForm";
import { ReviewsList } from "./ReviewsList";
import { OrganizationRatingStats } from "./OrganizationRatingStats";
import { useReviews } from "@/hooks/useReviews";
import { useAuth } from "@/hooks/useAuth";
import { StarIcon, MessageSquarePlus } from "lucide-react";

interface ReviewsSectionProps {
  organizationId: string;
  organizationName: string;
  orderId?: string; // Si on vient d'une commande spécifique
  canUserReview?: boolean; // Nouvelle prop pour contrôler si l'utilisateur peut évaluer
}

export const ReviewsSection = ({ 
  organizationId, 
  organizationName,
  orderId,
  canUserReview = true // Par défaut, l'utilisateur peut évaluer (rétrocompatibilité)
}: ReviewsSectionProps) => {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const { 
    reviews, 
    organizationRating, 
    loading, 
    fetchReviews 
  } = useReviews();
  const { user } = useAuth();

  // Charger les données au montage
  useEffect(() => {
    fetchReviews(organizationId);
  }, [organizationId]);

  // Vérifier si l'utilisateur a déjà laissé un avis
  const userHasReviewed = reviews.some(review => review.reviewer_id === user?.id);

  const handleReviewSuccess = () => {
    setShowReviewForm(false);
    fetchReviews(organizationId);
  };

  const canLeaveReview = user && !userHasReviewed && canUserReview;

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            Chargement des avis...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec statistiques */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Avis clients</h2>
          <p className="text-muted-foreground">
            Découvrez ce que pensent les clients de {organizationName}
          </p>
        </div>

        {canLeaveReview && !showReviewForm && (
          <Button onClick={() => setShowReviewForm(true)} className="gap-2">
            <StarIcon className="h-4 w-4" />
            Laisser un avis
          </Button>
        )}
      </div>

      {/* Formulaire d'avis */}
      {showReviewForm && (
        <ReviewForm
          organizationId={organizationId}
          organizationName={organizationName}
          orderId={orderId}
          onSuccess={handleReviewSuccess}
          onCancel={() => setShowReviewForm(false)}
        />
      )}

      {/* Message si l'utilisateur a déjà évalué */}
      {user && userHasReviewed && !showReviewForm && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-blue-700">
              <MessageSquarePlus className="h-5 w-5" />
              <p className="text-sm">
                Merci ! Vous avez déjà évalué cet éleveur. Votre avis apparaît ci-dessous.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Message si l'utilisateur ne peut pas évaluer */}
      {user && !canUserReview && !userHasReviewed && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-yellow-700">
              <MessageSquarePlus className="h-5 w-5" />
              <p className="text-sm">
                Pour laisser un avis sur cet éleveur, vous devez d'abord effectuer une commande avec lui et la recevoir.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="stats" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="stats">Statistiques</TabsTrigger>
          <TabsTrigger value="reviews" className="relative">
            Tous les avis
            {reviews.length > 0 && (
              <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                {reviews.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stats" className="mt-6">
          <OrganizationRatingStats organizationRating={organizationRating} />
        </TabsContent>

        <TabsContent value="reviews" className="mt-6">
          <ReviewsList 
            reviews={reviews}
            organizationId={organizationId}
            onReviewUpdate={() => fetchReviews(organizationId)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};