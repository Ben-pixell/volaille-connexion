import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, MessageSquarePlus } from "lucide-react";
import { ReviewForm } from "./ReviewForm";

interface ReviewRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  organizationId: string;
  organizationName: string;
}

export const ReviewRequestModal = ({
  isOpen,
  onClose,
  orderId,
  organizationId,
  organizationName
}: ReviewRequestModalProps) => {
  const [showReviewForm, setShowReviewForm] = useState(false);

  const handleReviewSuccess = () => {
    setShowReviewForm(false);
    onClose();
  };

  if (showReviewForm) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <ReviewForm
            organizationId={organizationId}
            organizationName={organizationName}
            orderId={orderId}
            onSuccess={handleReviewSuccess}
            onCancel={() => setShowReviewForm(false)}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100">
              <Star className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">
                Merci pour votre confirmation !
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="text-center text-base leading-relaxed">
            Donnez-nous votre avis sur cette commande avec{" "}
            <span className="font-medium text-foreground">{organizationName}</span>{" "}
            pour améliorer nos services.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 mt-6">
          <Button
            onClick={() => setShowReviewForm(true)}
            className="w-full gap-2"
            size="lg"
          >
            <MessageSquarePlus className="h-5 w-5" />
            Laisser un avis
          </Button>
          
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full"
            size="lg"
          >
            Plus tard
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};