import React from 'react';
import { useSearchParams } from 'react-router-dom';
import MessagingCenter from '@/components/MessagingCenter';
import { NotificationSettings } from '@/components/NotificationSettings';
import AppHeader from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Messages: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contactUserId = searchParams.get('contact');

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-4 sm:mb-8">
            <div className="flex items-center gap-2 sm:gap-4 mb-3 sm:mb-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-1 sm:gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-xs sm:text-sm">Retour</span>
              </Button>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 sm:mb-2">
              Messagerie
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Communiquez directement avec les autres utilisateurs de la plateforme
            </p>
          </div>
          <div className="space-y-6">
            <NotificationSettings />
            <MessagingCenter contactUserId={contactUserId} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Messages;