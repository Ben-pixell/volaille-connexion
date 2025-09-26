import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Eye, Shield, Star, ThumbsDown, Ban, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  is_published: boolean;
  is_verified: boolean;
  helpful_count: number;
  created_at: string;
  reviewer_id: string;
  organization_id: string;
  organization_name: string;
  reviewer_username: string;
  quality_rating: number | null;
  delivery_rating: number | null;
  communication_rating: number | null;
}

export const AdminReviewModeration = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [moderationReason, setModerationReason] = useState('');
  const { toast } = useToast();

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      // Récupérer les profils et organisations séparément
      const reviewerIds = [...new Set(data?.map(r => r.reviewer_id) || [])];
      const organizationIds = [...new Set(data?.map(r => r.organization_id) || [])];

      const [profilesData, organizationsData] = await Promise.all([
        supabase.from('profiles').select('user_id, username').in('user_id', reviewerIds),
        supabase.from('organizations').select('id, name').in('id', organizationIds)
      ]);

      if (error) throw error;

      const reviewsData: Review[] = (data || []).map(review => {
        const profile = profilesData.data?.find(p => p.user_id === review.reviewer_id);
        const organization = organizationsData.data?.find(o => o.id === review.organization_id);
        
        return {
          id: review.id,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          is_published: review.is_published,
          is_verified: review.is_verified,
          helpful_count: review.helpful_count || 0,
          created_at: review.created_at,
          reviewer_id: review.reviewer_id,
          organization_id: review.organization_id,
          organization_name: organization?.name || 'Organisation inconnue',
          reviewer_username: profile?.username || 'Utilisateur inconnu',
          quality_rating: review.quality_rating,
          delivery_rating: review.delivery_rating,
          communication_rating: review.communication_rating,
        };
      });

      setReviews(reviewsData);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les avis: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const moderateReview = async (reviewId: string, action: 'publish' | 'unpublish' | 'delete') => {
    try {
      if (action === 'delete') {
        const { error } = await supabase
          .from('reviews')
          .delete()
          .eq('id', reviewId);
        
        if (error) throw error;
        
        toast({
          title: 'Avis supprimé',
          description: 'L\'avis a été supprimé définitivement'
        });
      } else {
        const { error } = await supabase
          .from('reviews')
          .update({ is_published: action === 'publish' })
          .eq('id', reviewId);
        
        if (error) throw error;
        
        toast({
          title: action === 'publish' ? 'Avis publié' : 'Avis masqué',
          description: `L'avis a été ${action === 'publish' ? 'rendu public' : 'masqué'}`
        });
      }

      await fetchReviews();
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de modérer l\'avis: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const getStatusBadge = (review: Review) => {
    if (!review.is_published) {
      return <Badge variant="destructive">Masqué</Badge>;
    }
    return review.is_verified ? 
      <Badge variant="default">Publié • Vérifié</Badge> : 
      <Badge variant="secondary">Publié</Badge>;
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredReviews = reviews.filter(review => {
    const matchesSearch = 
      review.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.reviewer_username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.organization_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'published' && review.is_published) ||
      (statusFilter === 'hidden' && !review.is_published) ||
      (statusFilter === 'verified' && review.is_verified);

    const matchesRating =
      ratingFilter === 'all' ||
      review.rating.toString() === ratingFilter;

    return matchesSearch && matchesStatus && matchesRating;
  });

  useEffect(() => {
    fetchReviews();
  }, []);

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Star className="w-4 h-4 mr-2" />
              Total des avis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reviews.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              Avis publiés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {reviews.filter(r => r.is_published).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Ban className="w-4 h-4 mr-2" />
              Avis masqués
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {reviews.filter(r => !r.is_published).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Shield className="w-4 h-4 mr-2" />
              Achats vérifiés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {reviews.filter(r => r.is_verified).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtres */}
      <Card>
        <CardHeader>
          <CardTitle>Modération des avis</CardTitle>
          <CardDescription>
            Gérer la publication et la suppression des avis utilisateurs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Rechercher</Label>
              <Input
                placeholder="Titre, commentaire, utilisateur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Statut</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les avis</SelectItem>
                  <SelectItem value="published">Publiés</SelectItem>
                  <SelectItem value="hidden">Masqués</SelectItem>
                  <SelectItem value="verified">Vérifiés</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Note</Label>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les notes</SelectItem>
                  <SelectItem value="5">5 étoiles</SelectItem>
                  <SelectItem value="4">4 étoiles</SelectItem>
                  <SelectItem value="3">3 étoiles</SelectItem>
                  <SelectItem value="2">2 étoiles</SelectItem>
                  <SelectItem value="1">1 étoile</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button onClick={fetchReviews} disabled={loading} className="w-full">
                {loading ? 'Actualisation...' : 'Actualiser'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tableau des avis */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Avis</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Auteur</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReviews.map((review) => (
                <TableRow key={review.id}>
                  <TableCell>
                    <div className="max-w-xs">
                      {review.title && (
                        <div className="font-medium truncate">{review.title}</div>
                      )}
                      <div className="text-sm text-muted-foreground line-clamp-2">
                        {review.comment || 'Pas de commentaire'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {review.organization_name}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      @{review.reviewer_username}
                      {review.is_verified && (
                        <Shield className="w-3 h-3 text-blue-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className={`flex items-center gap-1 ${getRatingColor(review.rating)}`}>
                      <Star className="w-4 h-4 fill-current" />
                      <span className="font-medium">{review.rating}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(review)}
                  </TableCell>
                  <TableCell>
                    {new Date(review.created_at).toLocaleDateString('fr-FR')}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setSelectedReview(review)}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Voir
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Détails de l'avis</DialogTitle>
                            <DialogDescription>
                              Avis de @{review.reviewer_username} pour {review.organization_name}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="flex items-center gap-4">
                              <div className={`flex items-center gap-1 ${getRatingColor(review.rating)}`}>
                                <Star className="w-5 h-5 fill-current" />
                                <span className="font-medium text-lg">{review.rating}/5</span>
                              </div>
                              {getStatusBadge(review)}
                            </div>
                            
                            {review.title && (
                              <div>
                                <h4 className="font-medium">Titre</h4>
                                <p>{review.title}</p>
                              </div>
                            )}
                            
                            {review.comment && (
                              <div>
                                <h4 className="font-medium">Commentaire</h4>
                                <p className="text-sm text-muted-foreground">{review.comment}</p>
                              </div>
                            )}
                            
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              {review.quality_rating && (
                                <div>
                                  <span className="font-medium">Qualité:</span> {review.quality_rating}/5
                                </div>
                              )}
                              {review.delivery_rating && (
                                <div>
                                  <span className="font-medium">Livraison:</span> {review.delivery_rating}/5
                                </div>
                              )}
                              {review.communication_rating && (
                                <div>
                                  <span className="font-medium">Communication:</span> {review.communication_rating}/5
                                </div>
                              )}
                            </div>

                            <div className="flex gap-2">
                              {review.is_published ? (
                                <Button
                                  variant="outline"
                                  onClick={() => moderateReview(review.id, 'unpublish')}
                                >
                                  <Ban className="w-4 h-4 mr-2" />
                                  Masquer
                                </Button>
                              ) : (
                                <Button
                                  onClick={() => moderateReview(review.id, 'publish')}
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Publier
                                </Button>
                              )}
                              <Button
                                variant="destructive"
                                onClick={() => moderateReview(review.id, 'delete')}
                              >
                                <AlertTriangle className="w-4 h-4 mr-2" />
                                Supprimer
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredReviews.length === 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Aucun avis trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};