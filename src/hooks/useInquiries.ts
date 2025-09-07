import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Inquiry = Tables<'inquiries'>;

export const useInquiries = () => {
  const [sentInquiries, setSentInquiries] = useState<Inquiry[]>([]);
  const [receivedInquiries, setReceivedInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchSentInquiries = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*')
        .eq('from_user_id', user.id);

      if (error) throw error;

      setSentInquiries(data || []);
    } catch (error: any) {
      console.error('Error fetching sent inquiries:', error);
    }
  };

  const fetchReceivedInquiries = async () => {
    if (!user) return;

    try {
      // Get user's organizations first
      const { data: orgMembers, error: orgError } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id);

      if (orgError) throw orgError;

      if (!orgMembers || orgMembers.length === 0) {
        setReceivedInquiries([]);
        return;
      }

      const orgIds = orgMembers.map(m => m.organization_id);

      const { data, error } = await supabase
        .from('inquiries')
        .select('*')
        .in('to_organization_id', orgIds);

      if (error) throw error;

      setReceivedInquiries(data || []);
    } catch (error: any) {
      console.error('Error fetching received inquiries:', error);
    }
  };

  const fetchAllInquiries = async () => {
    setLoading(true);
    await Promise.all([
      fetchSentInquiries(),
      fetchReceivedInquiries()
    ]);
    setLoading(false);
  };

  const createInquiry = async (inquiryData: {
    listing_id: string;
    to_organization_id: string;
    message: string;
    quantity: number;
  }) => {
    if (!user) return { error: 'No user logged in' };

    try {
      const { data, error } = await supabase
        .from('inquiries')
        .insert({
          ...inquiryData,
          from_user_id: user.id
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Demande envoyée",
        description: "Votre demande a été envoyée à l'éleveur"
      });

      fetchSentInquiries();
      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const respondToInquiry = async (id: string, response: string, status: 'responded' | 'closed' = 'responded') => {
    try {
      const { error } = await supabase
        .from('inquiries')
        .update({ 
          response,
          status
        })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Réponse envoyée",
        description: "Votre réponse a été envoyée"
      });

      fetchReceivedInquiries();
      return { error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { error };
    }
  };

  useEffect(() => {
    if (user) {
      fetchAllInquiries();
    }
  }, [user]);

  return {
    sentInquiries,
    receivedInquiries,
    loading,
    fetchAllInquiries,
    createInquiry,
    respondToInquiry
  };
};