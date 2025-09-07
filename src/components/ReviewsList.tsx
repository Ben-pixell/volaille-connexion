import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StarRating, StarDisplay } from "./StarRating";
import { useReviews } from "@/hooks/useReviews";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { 
  ThumbsUp, 
  ThumbsDown, 
  Shield, 
  MoreHorizontal,
  Edit,
  Trash2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Tables } from "@/integrations/supabase/types";

type Review = Tables<'reviews'> & {
  profiles?: {
    username: string;
    full_name: string;
  };
};

interface ReviewsListProps {
  reviews: Review[];
  organizationId: string;
  onReviewUpdate?: () => void;
}

const ReviewCard = ({ review, onVote, onEdit, onDelete, canModify }: {
  review: Review;
  onVote: (reviewId: string, isHelpful: boolean) => void;
  onEdit?: (review: Review) => void;
  onDelete?: (reviewId: string) => void;
  canModify: boolean;
}) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar placeholder */}
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-medium">
                {review.profiles?.full_name?.[0] || review.profiles?.username?.[0] || '?'}
              </span>
            </div>
            
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-medium">
                  {review.profiles?.full_name || review.profiles?.username || 'Utilisateur'}
                </h4>
                {review.is_verified && (
                  <div title="Avis vérifié">
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Shield className="h-3 w-3" />
                      Vérifié
                    </Badge>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 mt-1">
                <StarRating rating={review.rating} size="sm" />
                <span className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(review.created_at), { 
                    addSuffix: true, 
                    locale: fr 
                  })}
                </span>
              </div>
            </div>
          </div>

          {canModify && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onEdit && (
                  <DropdownMenuItem onClick={() => onEdit(review)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Modifier
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem 
                    onClick={() => onDelete(review.id)}
                    className="text-red-600"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Supprimer
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {review.title && (
          <h5 className="font-medium text-foreground mt-2">{review.title}</h5>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {review.comment && (
          <p className="text-sm leading-relaxed">{review.comment}</p>
        )}

        {/* Critères détaillés */}
        {(review.quality_rating || review.delivery_rating || review.communication_rating) && (
          <>
            <Separator />
            <div className="space-y-2">
              <h6 className="text-sm font-medium text-muted-foreground">Évaluation détaillée</h6>
              <div className="grid gap-2 text-sm">
                {review.quality_rating && (
                  <div className="flex items-center justify-between">
                    <span>Qualité</span>
                    <StarRating rating={review.quality_rating} size="sm" />
                  </div>
                )}
                {review.delivery_rating && (
                  <div className="flex items-center justify-between">
                    <span>Service</span>
                    <StarRating rating={review.delivery_rating} size="sm" />
                  </div>
                )}
                {review.communication_rating && (
                  <div className="flex items-center justify-between">
                    <span>Communication</span>
                    <StarRating rating={review.communication_rating} size="sm" />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onVote(review.id, true)}
              className="text-muted-foreground hover:text-green-600"
            >
              <ThumbsUp className="h-4 w-4 mr-1" />
              Utile ({review.helpful_count || 0})
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onVote(review.id, false)}
              className="text-muted-foreground hover:text-red-600"
            >
              <ThumbsDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ReviewsList = ({ reviews, organizationId, onReviewUpdate }: ReviewsListProps) => {
  const { voteReviewHelpful, deleteReview } = useReviews();
  const { user } = useAuth();

  const handleVote = async (reviewId: string, isHelpful: boolean) => {
    await voteReviewHelpful(reviewId, isHelpful);
    if (onReviewUpdate) {
      onReviewUpdate();
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet avis ?')) {
      await deleteReview(reviewId);
      if (onReviewUpdate) {
        onReviewUpdate();
      }
    }
  };

  if (reviews.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            <p>Aucun avis pour le moment</p>
            <p className="text-sm mt-1">Soyez le premier à laisser un avis !</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <ReviewCard
          key={review.id}
          review={review}
          onVote={handleVote}
          onDelete={handleDelete}
          canModify={user?.id === review.reviewer_id}
        />
      ))}
    </div>
  );
};