import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { StarDisplay } from "./StarRating";
import { Star } from "lucide-react";

interface OrganizationRatingStatsProps {
  organizationRating: {
    organization_id: string;
    organization_name: string;
    total_reviews: number;
    verified_reviews: number;
    average_rating: number;
    average_quality: number;
    average_delivery: number;
    average_communication: number;
    five_stars: number;
    four_stars: number;
    three_stars: number;
    two_stars: number;
    one_star: number;
  } | null;
}

export const OrganizationRatingStats = ({ organizationRating }: OrganizationRatingStatsProps) => {
  if (!organizationRating || organizationRating.total_reviews === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            <Star className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
            <p className="font-medium">Aucune évaluation</p>
            <p className="text-sm">Cet éleveur n'a pas encore d'avis</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { 
    total_reviews, 
    verified_reviews,
    average_rating,
    average_quality,
    average_delivery,
    average_communication,
    five_stars,
    four_stars,
    three_stars,
    two_stars,
    one_star
  } = organizationRating;

  const ratingDistribution = [
    { stars: 5, count: five_stars },
    { stars: 4, count: four_stars },
    { stars: 3, count: three_stars },
    { stars: 2, count: two_stars },
    { stars: 1, count: one_star }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          Évaluations client
          <Badge variant="secondary">
            {total_reviews} avis
          </Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Note globale */}
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold">{average_rating.toFixed(1)}</div>
            <StarDisplay 
              rating={average_rating} 
              totalReviews={total_reviews}
              showText={false}
            />
          </div>
          
          <div className="flex-1 space-y-2">
            {ratingDistribution.map(({ stars, count }) => (
              <div key={stars} className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1 w-12">
                  <span>{stars}</span>
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                </div>
                <Progress 
                  value={(count / total_reviews) * 100} 
                  className="h-2 flex-1" 
                />
                <span className="w-8 text-muted-foreground">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Avis vérifiés */}
        {verified_reviews > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Avis vérifiés (achats confirmés)</span>
            <Badge variant="outline" className="gap-1">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              {verified_reviews} / {total_reviews}
            </Badge>
          </div>
        )}

        {/* Critères détaillés */}
        {(average_quality || average_delivery || average_communication) && (
          <div className="space-y-3 pt-4 border-t">
            <h4 className="font-medium text-sm">Évaluation détaillée</h4>
            <div className="space-y-2">
              {average_quality && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Qualité des produits</span>
                  <StarDisplay 
                    rating={average_quality} 
                    size="sm" 
                    showText={false}
                  />
                </div>
              )}
              
              {average_delivery && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Service et livraison</span>
                  <StarDisplay 
                    rating={average_delivery} 
                    size="sm" 
                    showText={false}
                  />
                </div>
              )}
              
              {average_communication && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Communication</span>
                  <StarDisplay 
                    rating={average_communication} 
                    size="sm" 
                    showText={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};