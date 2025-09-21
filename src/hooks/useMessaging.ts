import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface Conversation {
  id: string;
  participant_1_id: string;
  participant_2_id: string;
  participant_1_last_seen: string;
  participant_2_last_seen: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  // Joined data
  other_participant?: {
    id: string;
    username: string;
    full_name: string;
    avatar_url?: string;
  };
  last_message?: {
    content: string;
    sender_id: string;
    created_at: string;
  };
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  message_type: string;
  read: boolean;
  created_at: string;
  updated_at: string;
  metadata?: any;
  // Joined data
  sender?: {
    id: string;
    username: string;
    full_name: string;
    avatar_url?: string;
  };
}

export const useMessaging = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentConversation, setCurrentConversation] = useState<string | null>(null);

  // Fetch user conversations
  const fetchConversations = useCallback(async () => {
    if (!user) return [];

    try {
      setLoading(true);
      
      // First get conversations
      const { data: conversationData, error: convError } = await supabase
        .from('conversations')
        .select(`
          *
        `)
        .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
        .order('last_message_at', { ascending: false });

      if (convError) throw convError;

      if (!conversationData || conversationData.length === 0) {
        setConversations([]);
        return [];
      }

      // Get participant profiles
      const participantIds = conversationData.flatMap(conv => [
        conv.participant_1_id,
        conv.participant_2_id
      ]).filter(id => id !== user.id);

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, username, full_name, avatar_url')
        .in('user_id', participantIds);

      if (profileError) throw profileError;

      // Get last messages for each conversation
      const conversationIds = conversationData.map(conv => conv.id);
      const lastMessagesPromises = conversationIds.map(async (convId) => {
        const { data, error } = await supabase
          .from('messages')
          .select('conversation_id, content, sender_id, created_at')
          .eq('conversation_id', convId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        return error ? null : data;
      });

      const lastMessages = (await Promise.all(lastMessagesPromises)).filter(Boolean);

      // Get unread counts for each conversation
      const unreadCountsPromises = conversationIds.map(async (convId) => {
        const { count, error } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', convId)
          .eq('read', false)
          .neq('sender_id', user.id);
        
        return error ? { conversation_id: convId, count: 0 } : { conversation_id: convId, count: count || 0 };
      });

      const unreadCounts = await Promise.all(unreadCountsPromises);

      // Combine all data
      const enrichedConversations = conversationData.map(conv => {
        const otherParticipantId = conv.participant_1_id === user.id 
          ? conv.participant_2_id 
          : conv.participant_1_id;
        
        const otherParticipant = profiles?.find(p => p.user_id === otherParticipantId);
        const lastMessage = lastMessages?.find(msg => msg.conversation_id === conv.id);
        const unreadCount = unreadCounts?.find(uc => uc.conversation_id === conv.id);

        return {
          ...conv,
          other_participant: otherParticipant ? {
            id: otherParticipant.user_id,
            username: otherParticipant.username,
            full_name: otherParticipant.full_name,
            avatar_url: otherParticipant.avatar_url
          } : undefined,
          last_message: lastMessage,
          unread_count: unreadCount?.count || 0
        };
      });

      setConversations(enrichedConversations);
      return enrichedConversations;
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Erreur lors du chargement des conversations');
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch messages for a conversation
  const fetchMessages = async (conversationId: string) => {
    if (!user) return [];

    try {
      setLoading(true);

      const { data: messageData, error: msgError } = await supabase
        .from('messages')
        .select(`
          *
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (msgError) throw msgError;

      if (!messageData || messageData.length === 0) {
        setMessages([]);
        return [];
      }

      // Get sender profiles
      const senderIds = [...new Set(messageData.map(msg => msg.sender_id))];
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, username, full_name, avatar_url')
        .in('user_id', senderIds);

      if (profileError) throw profileError;

      // Combine message data with sender profiles
      const enrichedMessages = messageData.map(msg => ({
        ...msg,
        sender: profiles?.find(p => p.user_id === msg.sender_id) ? {
          id: profiles.find(p => p.user_id === msg.sender_id)!.user_id,
          username: profiles.find(p => p.user_id === msg.sender_id)!.username,
          full_name: profiles.find(p => p.user_id === msg.sender_id)!.full_name,
          avatar_url: profiles.find(p => p.user_id === msg.sender_id)!.avatar_url
        } : undefined
      }));

      setMessages(enrichedMessages);
      setCurrentConversation(conversationId);

      // Mark messages as read
      await markMessagesAsRead(conversationId);

      return enrichedMessages;
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Erreur lors du chargement des messages');
      return [];
    } finally {
      setLoading(false);
    }
  };

  // Start or get existing conversation with a user
  const startConversation = async (otherUserId: string) => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return null;
    }

    try {
      // Check if conversation already exists
      const { data: existingConv, error: checkError } = await supabase
        .from('conversations')
        .select('id')
        .or(`and(participant_1_id.eq.${user.id},participant_2_id.eq.${otherUserId}),and(participant_1_id.eq.${otherUserId},participant_2_id.eq.${user.id})`)
        .maybeSingle();

      if (checkError) {
        throw checkError;
      }

      if (existingConv) {
        return existingConv.id;
      }

      // Create new conversation
      const { data: newConv, error: createError } = await supabase
        .from('conversations')
        .insert({
          participant_1_id: user.id,
          participant_2_id: otherUserId
        })
        .select('id')
        .single();

      if (createError) throw createError;

      await fetchConversations(); // Refresh conversations list
      return newConv.id;
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error('Erreur lors de la création de la conversation');
      return null;
    }
  };

  // Send a message
  const sendMessage = async (conversationId: string, content: string, messageType: string = 'text') => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return null;
    }

    if (!content.trim()) {
      toast.error('Le message ne peut pas être vide');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          content: content.trim(),
          message_type: messageType
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Erreur lors de l\'envoi du message');
      return null;
    }
  };

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (conversationId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', user.id)
        .eq('read', false);

      if (error) throw error;

      // Update last seen timestamp - determine which participant field to update
      const { data: conversation } = await supabase
        .from('conversations')
        .select('participant_1_id, participant_2_id')
        .eq('id', conversationId)
        .single();

      if (conversation) {
        const updateField = conversation.participant_1_id === user.id 
          ? 'participant_1_last_seen' 
          : 'participant_2_last_seen';

        const { error: updateError } = await supabase
          .from('conversations')
          .update({
            [updateField]: new Date().toISOString()
          })
          .eq('id', conversationId);

        if (updateError) throw updateError;
      }

      // Mark all new_message notifications as read when opening any conversation
      // This ensures synchronization between message and notification systems
      const { error: notifError } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('type', 'new_message')
        .eq('read', false);

      if (notifError) {
        console.error('Error marking message notifications as read:', notifError);
      }

      // Update local state to reset unread count immediately
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? { ...conv, unread_count: 0 }
          : conv
      ));

      // Refresh conversations to ensure data consistency
      setTimeout(() => {
        fetchConversations();
      }, 500);
      
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, [user, fetchConversations]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) {
      setConversations([]);
      setMessages([]);
      setCurrentConversation(null);
      setLoading(false);
      return;
    }

    const conversationsChannel = supabase
      .channel('conversations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant_1_id=eq.${user.id}`
        },
        () => {
          fetchConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant_2_id=eq.${user.id}`
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    const messagesChannel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          const newMessage = payload.new as Message;
          if (newMessage.conversation_id === currentConversation) {
            fetchMessages(currentConversation);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(conversationsChannel);
      supabase.removeChannel(messagesChannel);
    };
  }, [user, currentConversation]);

  return {
    loading,
    conversations,
    messages,
    currentConversation,
    fetchConversations,
    fetchMessages,
    startConversation,
    sendMessage,
    markMessagesAsRead,
    setCurrentConversation
  };
};