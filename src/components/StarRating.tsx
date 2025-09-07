import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

export const StarRating = ({ 
  rating, 
  maxRating = 5, 
  size = "md", 
  interactive = false,
  onRatingChange,
  className 
}: StarRatingProps) => {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5", 
    lg: "h-6 w-6"
  };

  const handleStarClick = (starIndex: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(starIndex + 1);
    }
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {Array.from({ length: maxRating }, (_, index) => {
        const isFilled = index < rating;
        const isPartial = !isFilled && index < Math.ceil(rating) && rating % 1 !== 0;
        
        return (
          <button
            key={index}
            onClick={() => handleStarClick(index)}
            disabled={!interactive}
            className={cn(
              "relative transition-colors",
              interactive && "hover:scale-110 cursor-pointer",
              !interactive && "cursor-default"
            )}
            aria-label={`${index + 1} étoile${index > 0 ? 's' : ''}`}
          >
            <Star
              className={cn(
                sizeClasses[size],
                isFilled 
                  ? "fill-yellow-400 text-yellow-400" 
                  : isPartial
                  ? "fill-yellow-200 text-yellow-200"
                  : "fill-none text-muted-foreground"
              )}
            />
            
            {/* Étoile partielle */}
            {isPartial && (
              <Star
                className={cn(
                  sizeClasses[size],
                  "absolute inset-0 fill-yellow-400 text-yellow-400"
                )}
                style={{
                  clipPath: `inset(0 ${100 - (rating % 1) * 100}% 0 0)`
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

// Composant pour affichage simple avec note
export const StarDisplay = ({ 
  rating, 
  totalReviews, 
  size = "md",
  showText = true 
}: { 
  rating: number; 
  totalReviews?: number; 
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) => {
  return (
    <div className="flex items-center gap-2">
      <StarRating rating={rating} size={size} />
      
      {showText && (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{rating.toFixed(1)}</span>
          {totalReviews !== undefined && (
            <>
              <span>•</span>
              <span>{totalReviews} avis</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};