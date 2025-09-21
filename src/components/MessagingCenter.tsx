import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Send, MessageCircle, User, Search } from 'lucide-react';
import { useMessaging, Conversation, Message } from '@/hooks/useMessaging';
import { useAuth } from '@/hooks/useAuth';
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface UserSearchResult {
  user_id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
}

interface MessagingCenterProps {
  contactUserId?: string | null;
}

const MessagingCenter: React.FC<MessagingCenterProps> = ({ contactUserId }) => {
  const { user } = useAuth();
  const {
    loading,
    conversations,
    messages,
    currentConversation,
    fetchConversations,
    fetchMessages,
    startConversation,
    sendMessage,
    setCurrentConversation
  } = useMessaging();

  const [newMessage, setNewMessage] = useState('');
  const [searchUsers, setSearchUsers] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showNewConversationDialog, setShowNewConversationDialog] = useState(false);

  useEffect(() => {
    if (user) {
      fetchConversations();
      // Mark all message notifications as read when entering the messages page
      supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('type', 'new_message')
        .eq('read', false)
        .then(({ error }) => {
          if (error) {
            console.error('Error marking message notifications as read:', error);
          }
        });
    }
  }, [user, fetchConversations]);

  // Auto-open conversation when contactUserId is provided
  useEffect(() => {
    const autoOpenConversation = async () => {
      if (contactUserId && user && conversations.length > 0) {
        // Check if conversation already exists
        const existingConversation = conversations.find(conv => 
          conv.other_participant?.id === contactUserId
        );

        if (existingConversation) {
          // Open existing conversation
          setCurrentConversation(existingConversation.id);
          await fetchMessages(existingConversation.id);
        } else {
          // Create new conversation
          const conversationId = await startConversation(contactUserId);
          if (conversationId) {
            await fetchMessages(conversationId);
          }
        }
      }
    };

    autoOpenConversation();
  }, [contactUserId, user, conversations, startConversation, fetchMessages, setCurrentConversation]);

  const handleConversationClick = async (conversationId: string) => {
    setCurrentConversation(conversationId);
    await fetchMessages(conversationId);
    // Messages will be marked as read automatically in fetchMessages
  };

  const handleSendMessage = async () => {
    if (!currentConversation || !newMessage.trim()) return;

    const messageContent = newMessage.trim();
    setNewMessage(''); // Clear immediately for better UX

    const result = await sendMessage(currentConversation, messageContent);
    if (result) {
      // Refresh messages to show the new message
      await fetchMessages(currentConversation);
    } else {
      // Restore message on failure
      setNewMessage(messageContent);
    }
  };

  const handleSearchUsers = async () => {
    if (!searchUsers.trim() || !user) return;

    setSearchLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, username, full_name, avatar_url')
        .neq('user_id', user.id)
        .or(`username.ilike.%${searchUsers}%,full_name.ilike.%${searchUsers}%`)
        .limit(10);

      if (error) throw error;

      setSearchResults(data || []);
    } catch (error) {
      console.error('Error searching users:', error);
      toast.error('Erreur lors de la recherche d\'utilisateurs');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleStartNewConversation = async (userId: string) => {
    const conversationId = await startConversation(userId);
    if (conversationId) {
      setShowNewConversationDialog(false);
      setSearchUsers('');
      setSearchResults([]);
      await fetchMessages(conversationId);
    }
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return format(date, 'HH:mm');
    } else if (diffInHours < 7 * 24) {
      return format(date, 'EEE HH:mm', { locale: fr });
    } else {
      return format(date, 'dd/MM/yyyy', { locale: fr });
    }
  };

  const getCurrentConversation = () => {
    return conversations.find(conv => conv.id === currentConversation);
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <p className="text-muted-foreground">Connectez-vous pour accéder à la messagerie</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 h-[500px] sm:h-[600px]">
      {/* Conversations List */}
      <Card className="lg:col-span-1 order-2 lg:order-1">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Conversations
          </CardTitle>
          <Dialog open={showNewConversationDialog} onOpenChange={setShowNewConversationDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                Nouveau
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nouvelle conversation</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Rechercher un utilisateur..."
                    value={searchUsers}
                    onChange={(e) => setSearchUsers(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearchUsers()}
                  />
                  <Button onClick={handleSearchUsers} disabled={searchLoading}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
                <ScrollArea className="h-60">
                  <div className="space-y-2">
                    {searchResults.map((user) => (
                      <div
                        key={user.user_id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer"
                        onClick={() => handleStartNewConversation(user.user_id)}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback>
                            {user.full_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.full_name || user.username}</p>
                          <p className="text-xs text-muted-foreground">@{user.username}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-48 sm:h-64 lg:h-80">
            {loading && conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                Chargement...
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                Aucune conversation
              </div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={`p-3 cursor-pointer hover:bg-muted transition-colors ${
                      currentConversation === conversation.id ? 'bg-muted' : ''
                    }`}
                    onClick={() => handleConversationClick(conversation.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={conversation.other_participant?.avatar_url} />
                          <AvatarFallback>
                            {conversation.other_participant?.full_name?.charAt(0) || 
                             conversation.other_participant?.username?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        {(conversation.unread_count || 0) > 0 && (
                          <Badge 
                            variant="destructive" 
                            className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                          >
                            {conversation.unread_count}
                          </Badge>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {conversation.other_participant?.full_name || 
                           conversation.other_participant?.username || 'Utilisateur'}
                        </p>
                        {conversation.last_message && (
                          <p className="text-xs text-muted-foreground truncate">
                            {conversation.last_message.content}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {conversation.last_message_at && 
                          formatDistanceToNow(new Date(conversation.last_message_at), { 
                            addSuffix: true, 
                            locale: fr 
                          })
                        }
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Messages Area */}
      <Card className="lg:col-span-2 order-1 lg:order-2">
        {currentConversation ? (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={getCurrentConversation()?.other_participant?.avatar_url} />
                  <AvatarFallback>
                    {getCurrentConversation()?.other_participant?.full_name?.charAt(0) || 
                     getCurrentConversation()?.other_participant?.username?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                {getCurrentConversation()?.other_participant?.full_name || 
                 getCurrentConversation()?.other_participant?.username || 'Utilisateur'}
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-0">
              <ScrollArea className="h-64 sm:h-80 lg:h-96 p-2 sm:p-4">
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Aucun message pour le moment</p>
                      <p className="text-sm">Commencez la conversation !</p>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                         className={`flex ${
                           message.sender_id === user.id ? 'justify-end' : 'justify-start'
                         }`}
                       >
                         <div className="flex items-start gap-1 sm:gap-2 max-w-xs sm:max-w-sm lg:max-w-md">
                          {message.sender_id !== user.id && (
                            <Avatar className="h-6 w-6 mt-1">
                              <AvatarImage src={message.sender?.avatar_url} />
                              <AvatarFallback>
                                {message.sender?.full_name?.charAt(0) || 
                                 message.sender?.username?.charAt(0) || 'U'}
                              </AvatarFallback>
                            </Avatar>
                          )}
                           <div
                             className={`rounded-lg px-2 sm:px-3 py-1 sm:py-2 ${
                               message.sender_id === user.id
                                 ? 'bg-primary text-primary-foreground'
                                 : 'bg-muted'
                             }`}
                           >
                             <p className="text-xs sm:text-sm">{message.content}</p>
                             <p className="text-xs opacity-70 mt-1">
                               {formatMessageTime(message.created_at)}
                             </p>
                           </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
              <Separator />
              <div className="p-2 sm:p-4">
                <div className="flex gap-1 sm:gap-2">
                  <Input
                    placeholder="Tapez votre message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </>
        ) : (
          <CardContent className="flex items-center justify-center h-full">
            <div className="text-center text-muted-foreground">
              <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Sélectionnez une conversation pour commencer à discuter</p>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default MessagingCenter;