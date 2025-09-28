import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Review = Tables<'reviews'>;
type OrganizationRating = {
  organization_id: string;
  organization_name: string;
  organization_slug: string;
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
  first_review_date: string;
  latest_review_date: string;
};

export const useReviews = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [organizationRating, setOrganizationRating] = useState<OrganizationRating | null>(null);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  // Récupérer les avis pour une organisation
  const fetchReviews = async (organizationId: string) => {
    try {
      setLoading(true);
      
      // D'abord récupérer les avis
      const { data: reviewsData, error: reviewsError } = await supabase
        .from('reviews')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (reviewsError) throw reviewsError;

      // Récupérer les profils des reviewers
      let reviewsWithProfiles: Review[] = [];
      if (reviewsData && reviewsData.length > 0) {
        const reviewerIds = [...new Set(reviewsData.map(review => review.reviewer_id))];
        
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, username, full_name, avatar_url')
          .in('user_id', reviewerIds);

        if (profilesError) throw profilesError;

        // Combiner les données
        reviewsWithProfiles = reviewsData.map(review => ({
          ...review,
          profiles: profilesData?.find(profile => profile.user_id === review.reviewer_id) || null
        }));
      }

      setReviews(reviewsWithProfiles);

      // Récupérer les statistiques de notation
      try {
        const { data: allRatings } = await supabase.rpc('get_organization_ratings');
        const ratingData = allRatings?.find(rating => rating.organization_id === organizationId) || null;
        setOrganizationRating(ratingData);
      } catch (ratingError: any) {
        if (ratingError.code !== 'PGRST116') {
          throw ratingError;
        }
        setOrganizationRating(null);
      }
    } catch (error: any) {
      console.error('Error fetching reviews:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les avis",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Créer un nouvel avis
  const createReview = async (reviewData: {
    organizationId: string;
    rating: number;
    title?: string;
    comment?: string;
    qualityRating?: number;
    deliveryRating?: number;
    communicationRating?: number;
    orderId?: string;
  }) => {
    if (!user) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour laisser un avis",
        variant: "destructive"
      });
      return { error: 'Not authenticated' };
    }

    try {
      // Utiliser la fonction Supabase sécurisée
      const { data, error } = await supabase.rpc('create_review', {
        p_organization_id: reviewData.organizationId,
        p_rating: reviewData.rating,
        p_title: reviewData.title,
        p_comment: reviewData.comment,
        p_quality_rating: reviewData.qualityRating,
        p_delivery_rating: reviewData.deliveryRating,
        p_communication_rating: reviewData.communicationRating,
        p_order_id: reviewData.orderId
      });

      if (error) throw error;

      const result = data as { success: boolean; error?: string; review_id?: string };

      if (!result.success) {
        toast({
          title: "Erreur",
          description: result.error || "Impossible de créer l'avis",
          variant: "destructive"
        });
        return { error: result.error };
      }

      toast({
        title: "Avis publié",
        description: "Votre avis a été publié avec succès"
      });

      // Recharger les avis
      await fetchReviews(reviewData.organizationId);

      return { data: result };
    } catch (error: any) {
      console.error('Error creating review:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de créer l'avis",
        variant: "destructive"
      });
      return { error: error.message };
    }
  };

  // Voter sur l'utilité d'un avis
  const voteReviewHelpful = async (reviewId: string, isHelpful: boolean) => {
    if (!user) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour voter",
        variant: "destructive"
      });
      return { error: 'Not authenticated' };
    }

    try {
      const { data, error } = await supabase.rpc('vote_review_helpful', {
        p_review_id: reviewId,
        p_is_helpful: isHelpful
      });

      if (error) throw error;

      toast({
        title: "Vote enregistré",
        description: "Merci pour votre retour !"
      });

      return { data };
    } catch (error: any) {
      console.error('Error voting on review:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible d'enregistrer le vote",
        variant: "destructive"
      });
      return { error: error.message };
    }
  };

  // Récupérer les avis d'un utilisateur
  const fetchUserReviews = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          organizations!organization_id(name, slug)
        `)
        .eq('reviewer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (error: any) {
      console.error('Error fetching user reviews:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger vos avis",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Modifier un avis
  const updateReview = async (reviewId: string, updates: {
    rating?: number;
    title?: string;
    comment?: string;
    qualityRating?: number;
    deliveryRating?: number;
    communicationRating?: number;
  }) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      const { data, error } = await supabase
        .from('reviews')
        .update({
          rating: updates.rating,
          title: updates.title,
          comment: updates.comment,
          quality_rating: updates.qualityRating,
          delivery_rating: updates.deliveryRating,
          communication_rating: updates.communicationRating
        })
        .eq('id', reviewId)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Avis modifié",
        description: "Votre avis a été mis à jour"
      });

      return { data };
    } catch (error: any) {
      console.error('Error updating review:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de modifier l'avis",
        variant: "destructive"
      });
      return { error: error.message };
    }
  };

  // Supprimer un avis
  const deleteReview = async (reviewId: string) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);

      if (error) throw error;

      toast({
        title: "Avis supprimé",
        description: "Votre avis a été supprimé"
      });

      // Mettre à jour la liste locale
      setReviews(prev => prev.filter(r => r.id !== reviewId));

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting review:', error);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de supprimer l'avis",
        variant: "destructive"
      });
      return { error: error.message };
    }
  };

  return {
    reviews,
    organizationRating,
    loading,
    fetchReviews,
    createReview,
    voteReviewHelpful,
    fetchUserReviews,
    updateReview,
    deleteReview
  };
};