import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { usePaystack } from "@/hooks/usePaystack";
import { toast } from "sonner";

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkTransactionStatus } = usePaystack();
  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reference = searchParams.get('reference');
  const trxref = searchParams.get('trxref');

  useEffect(() => {
    const verifyTransaction = async () => {
      const transactionRef = reference || trxref;
      
      if (!transactionRef) {
        setError('Référence de transaction manquante');
        setLoading(false);
        return;
      }

      try {
        const result = await checkTransactionStatus(transactionRef);
        
        if (result) {
          setTransaction(result);
          
          if (result.status === 'paid') {
            toast.success('Paiement confirmé avec succès !');
          } else {
            toast.warning('Paiement en cours de traitement...');
          }
        } else {
          setError('Transaction non trouvée');
        }
      } catch (err) {
        console.error('Error verifying transaction:', err);
        setError('Erreur lors de la vérification du paiement');
      } finally {
        setLoading(false);
      }
    };

    verifyTransaction();
  }, [reference, trxref, checkTransactionStatus]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <h2 className="text-xl font-semibold">Vérification du paiement...</h2>
              <p className="text-muted-foreground">
                Nous vérifions le statut de votre transaction
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-6 w-6" />
              Erreur
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">{error}</p>
            <div className="flex gap-3">
              <Button onClick={() => navigate('/dashboard')} className="flex-1">
                Retour au Dashboard
              </Button>
              <Button variant="outline" onClick={() => navigate('/dashboard')} className="flex-1">
                Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isSuccess = transaction?.status === 'paid';
  const isPending = transaction?.status === 'pending';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-center justify-center">
            {isSuccess ? (
              <CheckCircle className="h-8 w-8 text-green-600" />
            ) : (
              <AlertCircle className="h-8 w-8 text-orange-500" />
            )}
            {isSuccess ? 'Paiement Réussi !' : 'Paiement en Cours'}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <Badge 
              variant={isSuccess ? "default" : "secondary"}
              className={isSuccess ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}
            >
              {isSuccess ? 'Confirmé' : 'En attente de confirmation'}
            </Badge>
            
            {isSuccess ? (
              <p className="text-lg text-muted-foreground">
                Votre paiement a été traité avec succès
              </p>
            ) : (
              <p className="text-lg text-muted-foreground">
                Votre paiement est en cours de traitement
              </p>
            )}
          </div>

          {transaction && (
            <div className="bg-muted/30 rounded-lg p-6 space-y-4">
              <h3 className="font-semibold text-lg">Détails de la transaction</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Référence:</span>
                  <p className="font-mono font-medium">{transaction.reference}</p>
                </div>
                
                <div>
                  <span className="text-muted-foreground">Montant:</span>
                  <p className="font-medium">
                    {transaction.amount.toLocaleString()} {transaction.currency}
                  </p>
                </div>
                
                <div>
                  <span className="text-muted-foreground">Description:</span>
                  <p className="font-medium">{transaction.description}</p>
                </div>
                
                <div>
                  <span className="text-muted-foreground">Date:</span>
                  <p className="font-medium">
                    {new Date(transaction.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>

                {transaction.payment_method && (
                  <div>
                    <span className="text-muted-foreground">Méthode:</span>
                    <p className="font-medium capitalize">{transaction.payment_method}</p>
                  </div>
                )}

                {transaction.paid_at && (
                  <div>
                    <span className="text-muted-foreground">Payé le:</span>
                    <p className="font-medium">
                      {new Date(transaction.paid_at).toLocaleString('fr-FR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {isSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-green-800">Prochaines étapes</h4>
                  <ul className="text-sm text-green-700 mt-2 space-y-1">
                    <li>• Votre abonnement est maintenant actif</li>
                    <li>• Un email de confirmation vous a été envoyé</li>
                    <li>• Vous pouvez maintenant accéder à toutes les fonctionnalités</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {isPending && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-orange-800">Information</h4>
                  <p className="text-sm text-orange-700 mt-1">
                    Votre paiement est en cours de traitement. 
                    Vous recevrez une notification dès confirmation.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button 
              onClick={() => navigate('/dashboard')} 
              className="flex-1 gradient-primary text-white"
            >
              Accéder au Dashboard
            </Button>
            <Button 
              variant="outline" 
              onClick={() => navigate('/dashboard')} 
              className="flex-1"
            >
              Retour au dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;