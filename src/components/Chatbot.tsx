import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, X, Send, Loader2, ExternalLink, Bot, User, Trash2, Copy, Maximize2, Minimize2, Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useBilling } from '@/hooks/useBilling';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface ActionMatch {
  type: string;
  label: string;
  fullMatch: string;
}

const MessageContent: React.FC<{ content: string }> = ({ content }) => {
  const navigate = useNavigate();
  const actionRegex = /\[ACTION:\s*(\w+)\s*\|\s*([^\]]+)\]/g;
  const parts: (string | ActionMatch)[] = [];
  let lastIndex = 0;
  let match;

  while ((match = actionRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.substring(lastIndex, match.index));
    }
    parts.push({
      type: match[1],
      label: match[2].trim(),
      fullMatch: match[0]
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push(content.substring(lastIndex));
  }

  const handleAction = (type: string) => {
    const actions: Record<string, string> = {
      CREATE_LISTING: '/dashboard?tab=create',
      VIEW_ORDERS: '/dashboard?tab=orders',
      VIEW_MESSAGES: '/messages',
      SEARCH_LISTINGS: '/dashboard?tab=browse',
      VIEW_PROFILE: '/profile',
      VIEW_ORGANIZATIONS: '/dashboard?tab=organizations',
      VIEW_SUBSCRIPTION: '/dashboard?tab=billing',
      CONTACT_SUPPORT: '/messages'
    };

    const path = actions[type];
    if (path) {
      navigate(path);
    }
  };

  return (
    <div className="space-y-2">
      {parts.map((part, index) => {
        if (typeof part === 'string') {
          return <span key={index} className="whitespace-pre-wrap">{part}</span>;
        } else {
          return (
            <Button
              key={index}
              variant="outline"
              size="sm"
              className="ml-1 h-7 text-xs"
              onClick={() => handleAction(part.type)}
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              {part.label}
            </Button>
          );
        }
      })}
    </div>
  );
};

const Chatbot: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: 'Bonjour ! Je suis votre assistant Easy-Volaille. Je peux vous aider avec vos questions sur l\'élevage, l\'achat/vente de volailles, ou l\'utilisation de la plateforme. Comment puis-je vous aider ?',
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { subscription, hasActiveSubscription, isOnTrialPlan, loading: billingLoading } = useBilling();

  // Vérifier si l'utilisateur a un abonnement payant (pas trial)
  const hasPaidSubscription = hasActiveSubscription() && !isOnTrialPlan();

  const quickQuestions = [
    "Comment créer une annonce ?",
    "Comment confirmer une livraison ?",
    "Conseils pour gérer mon élevage",
    "Comment contacter un éleveur ?"
  ];

  // Load chat history when opening the chatbot
  useEffect(() => {
    const loadHistory = async () => {
      if (!isOpen || historyLoaded) return;
      
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: chatHistory, error } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true })
          .limit(50);

        if (error) throw error;

        if (chatHistory && chatHistory.length > 0) {
          const historyMessages: Message[] = [];
          
          chatHistory.forEach((chat) => {
            historyMessages.push({
              id: `user-${chat.id}`,
              content: chat.message,
              isUser: true,
              timestamp: new Date(chat.created_at)
            });
            
            if (chat.response) {
              historyMessages.push({
                id: `ai-${chat.id}`,
                content: chat.response,
                isUser: false,
                timestamp: new Date(chat.created_at)
              });
            }
          });

          setMessages(prev => [...prev, ...historyMessages]);
        }
        
        setHistoryLoaded(true);
      } catch (error) {
        console.error('Error loading chat history:', error);
      }
    };

    loadHistory();
  }, [isOpen, historyLoaded]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    // Vérifier l'abonnement payant
    if (!hasPaidSubscription) {
      toast({
        title: "Abonnement requis",
        description: "L'assistant IA est réservé aux utilisateurs avec un abonnement payant.",
        variant: "destructive",
      });
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          throw new Error('Utilisateur non connecté');
        }

        const { data, error } = await supabase.functions.invoke('chat-ai', {
          body: {
            message: inputMessage,
            userId: user.id
          }
        });

        if (error) throw error;

        if (data.response) {
          const aiMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: data.response,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiMessage]);
        } else {
          throw new Error(data.error || 'Erreur de l\'IA');
        }
    } catch (error) {
      console.error('Erreur du chatbot:', error);
      toast({
        title: "Erreur",
        description: "Impossible de contacter l'assistant. Veuillez réessayer.",
        variant: "destructive",
      });
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Désolé, je rencontre des difficultés techniques. Veuillez réessayer dans quelques instants.',
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearHistory = () => {
    setMessages([{
      id: '1',
      content: 'Historique effacé. Comment puis-je vous aider ?',
      isUser: false,
      timestamp: new Date()
    }]);
    toast({
      title: "Historique effacé",
      description: "Vos messages ont été supprimés de cette session.",
    });
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copié",
      description: "Message copié dans le presse-papiers",
    });
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 h-12 w-12 rounded-full bg-primary hover:bg-primary/90 shadow-lg z-50 sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
          size="icon"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className={`fixed shadow-xl z-50 flex flex-col transition-all ${
          isFullscreen 
            ? 'inset-4 w-auto h-auto' 
            : 'bottom-4 right-4 w-[calc(100vw-2rem)] max-w-96 h-[calc(100vh-2rem)] max-h-[500px] sm:bottom-6 sm:right-6 sm:w-96 sm:h-[500px]'
        }`}>
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary animate-pulse" />
                Assistant Easy-Volaille
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearHistory}
                  className="h-8 w-8"
                  title="Effacer l'historique"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="h-8 w-8"
                  title={isFullscreen ? "Réduire" : "Plein écran"}
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
            {/* Notification si pas d'abonnement payant */}
            {!billingLoading && !hasPaidSubscription && (
              <Alert className="m-4 mb-0 border-primary/50 bg-primary/5">
                <Lock className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between gap-2">
                  <span className="text-sm">
                    L'assistant IA nécessite un abonnement payant
                  </span>
                  <Button 
                    size="sm" 
                    onClick={() => navigate('/dashboard?tab=billing')}
                    className="h-7"
                  >
                    Voir les plans
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            
            {/* Messages Area */}
            <ScrollArea className="flex-1 px-4 h-full">
              <div className="space-y-4 py-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-2 ${message.isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!message.isUser && (
                      <div className="flex-shrink-0 mt-1">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <Bot className="h-5 w-5 text-primary" />
                        </div>
                      </div>
                    )}
                    <div
                      className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                        message.isUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <MessageContent content={message.content} />
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-xs opacity-70">
                          {message.timestamp.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {!message.isUser && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 opacity-50 hover:opacity-100"
                            onClick={() => copyMessage(message.content)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {message.isUser && (
                      <div className="flex-shrink-0 mt-1">
                        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                          <User className="h-5 w-5 text-primary-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-2 justify-start">
                    <div className="flex-shrink-0 mt-1">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Bot className="h-5 w-5 text-primary" />
                      </div>
                    </div>
                    <div className="bg-muted text-muted-foreground rounded-lg px-4 py-3 text-sm flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                        <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                        <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Quick Questions */}
            {messages.length === 1 && !isLoading && hasPaidSubscription && (
              <div className="px-4 pb-2">
                <p className="text-xs text-muted-foreground mb-2">Questions rapides :</p>
                <div className="flex flex-wrap gap-2">
                  {quickQuestions.map((question, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      className="text-xs h-auto py-1.5"
                      onClick={() => {
                        setInputMessage(question);
                        setTimeout(() => sendMessage(), 100);
                      }}
                    >
                      {question}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="border-t p-4">
              <div className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={hasPaidSubscription ? "Tapez votre message..." : "Abonnement requis..."}
                  disabled={isLoading || !hasPaidSubscription}
                  className="flex-1"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || isLoading || !hasPaidSubscription}
                  size="icon"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};

export default Chatbot;