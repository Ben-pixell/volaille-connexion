import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, CheckCircle, Clock, RefreshCw, Search } from "lucide-react";
import { usePaystack } from "@/hooks/usePaystack";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useUserRoles } from "@/hooks/useUserRoles";

const AdminPaymentValidation = () => {
  const { validatePendingPayment } = usePaystack();
  const { isAdmin, loading: rolesLoading } = useUserRoles();
  const [pendingTransactions, setPendingTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const [searchReference, setSearchReference] = useState("");

  const fetchPendingTransactions = async () => {
    setLoading(true);
    try {
      // Use the secure admin function with audit logging
      const { data: transactions, error: transactionError } = await supabase
        .rpc('admin_list_payment_transactions', {
          p_status: 'pending',
          p_limit: 50,
          p_access_reason: 'Consultation des transactions en attente pour validation'
        });

      if (transactionError) throw transactionError;

      // Then, get user profiles for these transactions (admins have access via RLS)
      if (transactions && transactions.length > 0) {
        const userIds = [...new Set(transactions.map((t: any) => t.user_id))];
        
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('user_id, username, full_name')
          .in('user_id', userIds);

        if (profileError) {
          console.error('Error fetching profiles:', profileError);
        }

        // Merge the data
        const transactionsWithProfiles = transactions.map((transaction: any) => ({
          ...transaction,
          profile: profiles?.find(p => p.user_id === transaction.user_id) || null
        }));

        setPendingTransactions(transactionsWithProfiles);
      } else {
        setPendingTransactions([]);
      }
    } catch (error: any) {
      console.error('Error fetching pending transactions:', error);
      const errorMessage = error?.message || 'Erreur lors du chargement des transactions';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleValidatePayment = async (reference: string, transactionId: string) => {
    setValidatingId(transactionId);
    
    try {
      const result = await validatePendingPayment(reference);
      
      if (result) {
        toast.success('Paiement validé avec succès');
        // Refresh the list
        await fetchPendingTransactions();
      }
    } catch (error) {
      console.error('Error validating payment:', error);
    } finally {
      setValidatingId(null);
    }
  };

  const handleSearchValidation = async () => {
    if (!searchReference.trim()) {
      toast.error('Veuillez saisir une référence de transaction');
      return;
    }

    setValidatingId('search');
    
    try {
      const result = await validatePendingPayment(searchReference.trim());
      
      if (result) {
        toast.success('Paiement validé avec succès');
        setSearchReference("");
        await fetchPendingTransactions();
      }
    } catch (error) {
      console.error('Error validating payment:', error);
    } finally {
      setValidatingId(null);
    }
  };

  useEffect(() => {
    if (!rolesLoading && isAdmin()) {
      fetchPendingTransactions();
    }
  }, [rolesLoading]);

  if (rolesLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Chargement...</p>
        </CardContent>
      </Card>
    );
  }

  if (!isAdmin()) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Accès refusé
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Cette fonctionnalité est réservée aux administrateurs uniquement.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Validation des Paiements en Attente
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Manual validation section */}
          <div className="border-2 border-dashed border-border rounded-lg p-4 space-y-4">
            <h3 className="font-medium flex items-center gap-2">
              <Search className="h-4 w-4" />
              Validation Manuelle
            </h3>
            <div className="flex gap-2">
              <div className="flex-1">
                <Label htmlFor="search-reference">Référence de transaction</Label>
                <Input
                  id="search-reference"
                  value={searchReference}
                  onChange={(e) => setSearchReference(e.target.value)}
                  placeholder="Ex: TXN_xyz123..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchValidation()}
                />
              </div>
              <div className="flex items-end">
                <Button 
                  onClick={handleSearchValidation}
                  disabled={validatingId === 'search'}
                  className="min-w-[120px]"
                >
                  {validatingId === 'search' ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Valider
                </Button>
              </div>
            </div>
          </div>

          {/* Refresh button */}
          <div className="flex justify-between items-center">
            <h3 className="font-medium">Transactions en attente ({pendingTransactions.length})</h3>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchPendingTransactions}
              disabled={loading}
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Actualiser
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Pending transactions table */}
      <Card>
        <CardContent className="p-0">
          {pendingTransactions.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium">Aucune transaction en attente</h3>
              <p className="text-muted-foreground">
                Toutes les transactions sont à jour !
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead>Référence</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {transaction.profile?.full_name || transaction.profile?.username || 'Utilisateur inconnu'}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {transaction.profile?.username}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">
                        {transaction.reference}
                      </code>
                    </TableCell>
                    <TableCell className="font-medium">
                      {transaction.amount.toLocaleString()} {transaction.currency}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs truncate">
                        {transaction.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(transaction.created_at).toLocaleDateString('fr-FR')}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        <Clock className="h-3 w-3 mr-1" />
                        En attente
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleValidatePayment(transaction.reference, transaction.id)}
                        disabled={validatingId === transaction.id}
                        className="min-w-[100px]"
                      >
                        {validatingId === transaction.id ? (
                          <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                        ) : (
                          <CheckCircle className="h-3 w-3 mr-1" />
                        )}
                        Valider
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5" />
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium text-foreground">Comment valider un paiement :</p>
              <ul className="space-y-1 ml-4">
                <li>• <strong>Automatique :</strong> Les webhooks Paystack valident normalement les paiements automatiquement</li>
                <li>• <strong>Manuel :</strong> Si un paiement reste en attente, utilisez le bouton "Valider" pour vérifier son statut sur Paystack</li>
                <li>• <strong>Recherche :</strong> Vous pouvez aussi saisir directement une référence de transaction pour la valider</li>
                <li>• <strong>Sécurité :</strong> La validation vérifie toujours le statut réel sur Paystack avant de confirmer</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPaymentValidation;