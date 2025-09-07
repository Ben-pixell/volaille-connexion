import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  CreditCard, 
  Calendar, 
  DollarSign, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  RefreshCw 
} from "lucide-react";
import { usePaystack, type PaymentTransaction } from "@/hooks/usePaystack";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

const PaymentHistory = () => {
  const { transactions, loading, fetchTransactions } = usePaystack();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTransactions();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
      case 'success':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'failed':
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
      case 'success':
        return <CheckCircle className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'failed':
      case 'cancelled':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <CreditCard className="h-4 w-4" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'Payé';
      case 'pending':
        return 'En attente';
      case 'failed':
        return 'Échoué';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  const formatPaymentMethod = (method: string) => {
    if (!method) return 'Non spécifié';
    
    switch (method.toLowerCase()) {
      case 'card':
        return 'Carte bancaire';
      case 'mobile_money':
        return 'Mobile Money';
      case 'bank_transfer':
        return 'Virement bancaire';
      case 'bank':
        return 'Banque';
      default:
        return method;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Historique des paiements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex justify-between items-start p-4 border rounded-lg">
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-48"></div>
                    <div className="h-3 bg-muted rounded w-32"></div>
                  </div>
                  <div className="h-6 bg-muted rounded w-16"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Historique des paiements
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Aucune transaction</h3>
            <p className="text-muted-foreground">
              Vos paiements et transactions apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="border rounded-lg p-4 hover:bg-muted/30 transition-colors">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">{transaction.description}</h4>
                      <Badge 
                        variant="outline" 
                        className={`${getStatusColor(transaction.status)} border`}
                      >
                        <span className="flex items-center gap-1">
                          {getStatusIcon(transaction.status)}
                          {getStatusText(transaction.status)}
                        </span>
                      </Badge>
                    </div>
                    
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDistanceToNow(new Date(transaction.created_at), { 
                            addSuffix: true, 
                            locale: fr 
                          })}
                        </span>
                        
                        {transaction.payment_method && (
                          <span className="flex items-center gap-1">
                            <CreditCard className="h-3 w-3" />
                            {formatPaymentMethod(transaction.payment_method)}
                          </span>
                        )}
                      </div>
                      
                      <div className="font-mono text-xs">
                        Réf: {transaction.reference}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-1 text-lg font-semibold">
                      <DollarSign className="h-4 w-4" />
                      {transaction.amount.toLocaleString()}
                      <span className="text-sm font-normal text-muted-foreground">
                        {transaction.currency}
                      </span>
                    </div>
                    
                    {transaction.paid_at && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Payé le {new Date(transaction.paid_at).toLocaleDateString('fr-FR')}
                      </div>
                    )}
                  </div>
                </div>

                {transaction.paystack_reference && (
                  <>
                    <Separator className="my-2" />
                    <div className="text-xs text-muted-foreground">
                      Paystack: {transaction.paystack_reference}
                    </div>
                  </>
                )}
              </div>
            ))}

            {transactions.length >= 50 && (
              <div className="text-center pt-4">
                <Button variant="outline" size="sm">
                  Voir plus de transactions
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PaymentHistory;