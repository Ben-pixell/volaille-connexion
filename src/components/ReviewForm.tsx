import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StarRating } from "./StarRating";
import { useReviews } from "@/hooks/useReviews";
import { useAuth } from "@/hooks/useAuth";
import { Shield } from "lucide-react";

interface ReviewFormProps {
  organizationId: string;
  organizationName: string;
  orderId?: string; // Si l'avis est lié à une commande spécifique
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const ReviewForm = ({ 
  organizationId, 
  organizationName, 
  orderId,
  onSuccess,
  onCancel 
}: ReviewFormProps) => {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [qualityRating, setQualityRating] = useState(0);
  const [deliveryRating, setDeliveryRating] = useState(0);
  const [communicationRating, setCommunicationRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { createReview } = useReviews();
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (rating === 0) {
      return;
    }

    setIsSubmitting(true);
    
    const { error } = await createReview({
      organizationId,
      rating,
      title: title.trim() || undefined,
      comment: comment.trim() || undefined,
      qualityRating: qualityRating || undefined,
      deliveryRating: deliveryRating || undefined,
      communicationRating: communicationRating || undefined,
      orderId
    });

    setIsSubmitting(false);

    if (!error && onSuccess) {
      onSuccess();
    }
  };

  const isValid = rating > 0;

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Connectez-vous pour laisser un avis
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Évaluer {organizationName}
          {orderId && (
            <div title="Avis vérifié - basé sur un achat">
              <Shield className="h-4 w-4 text-green-600" />
            </div>
          )}
        </CardTitle>
        {orderId && (
          <p className="text-sm text-muted-foreground">
            Avis vérifié basé sur votre commande
          </p>
        )}
      </CardHeader>
      
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Note globale */}
          <div className="space-y-2">
            <Label className="text-base font-medium">
              Note globale <span className="text-red-500">*</span>
            </Label>
            <StarRating
              rating={rating}
              interactive
              onRatingChange={setRating}
              size="lg"
            />
            {rating === 0 && (
              <p className="text-sm text-red-500">Veuillez donner une note</p>
            )}
          </div>

          {/* Titre de l'avis */}
          <div className="space-y-2">
            <Label htmlFor="title">Titre de votre avis (optionnel)</Label>
            <Input
              id="title"
              placeholder="Résumez votre expérience..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
            />
          </div>

          {/* Commentaire */}
          <div className="space-y-2">
            <Label htmlFor="comment">Votre commentaire (optionnel)</Label>
            <Textarea
              id="comment"
              placeholder="Partagez votre expérience avec cet éleveur..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground">
              {comment.length}/1000 caractères
            </p>
          </div>

          {/* Critères détaillés */}
          <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
            <h4 className="font-medium">Évaluation détaillée (optionnel)</h4>
            
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label className="text-sm">Qualité des produits</Label>
                <StarRating
                  rating={qualityRating}
                  interactive
                  onRatingChange={setQualityRating}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-sm">Service et livraison</Label>
                <StarRating
                  rating={deliveryRating}
                  interactive
                  onRatingChange={setDeliveryRating}
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-sm">Communication</Label>
                <StarRating
                  rating={communicationRating}
                  interactive
                  onRatingChange={setCommunicationRating}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? "Publication..." : "Publier l'avis"}
            </Button>
            
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};