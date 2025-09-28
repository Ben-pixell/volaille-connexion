import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Users, Package, Star, AlertCircle, Eye, Ban, CheckCircle, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  created_by: string;
  member_count: number;
  listing_count: number;
  order_count: number;
  avg_rating: number;
  review_count: number;
  owner_username: string;
  owner_full_name: string;
  status: 'active' | 'suspended' | 'pending';
}

export const AdminOrganizationManagement = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const { toast } = useToast();

  const fetchOrganizations = async () => {
    setLoading(true);
    try {
      // Récupérer les organisations
      const { data: orgsData, error: orgsError } = await supabase
        .from('organizations')
        .select('*');

      if (orgsError) throw orgsError;

      // Récupérer les membres et profils séparément
      const { data: membersData, error: membersError } = await supabase
        .from('organization_members')
        .select('*');

      if (membersError) throw membersError;

      const userIds = [...new Set(membersData?.map(m => m.user_id) || [])];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username, full_name')
        .in('user_id', userIds);

      if (orgsError) throw orgsError;

      // Récupérer les statistiques pour chaque organisation
      const { data: ratingsData, error: ratingsError } = await supabase
        .rpc('get_organization_ratings');

      if (ratingsError) throw ratingsError;

      // Compter les annonces par organisation
      const { data: listingsData, error: listingsError } = await supabase
        .from('listings')
        .select('organization_id')
        .eq('availability', true);

      if (listingsError) throw listingsError;

      // Compter les commandes par organisation
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('seller_organization_id');

      if (ordersError) throw ordersError;

      // Traiter les données
      const organizationsWithStats: Organization[] = (orgsData || []).map(org => {
        const orgMembers = membersData?.filter(m => m.organization_id === org.id) || [];
        const owner = orgMembers.find(m => m.role === 'owner');
        const ownerProfile = profilesData?.find(p => p.user_id === owner?.user_id);
        const ratings = ratingsData?.find(r => r.organization_id === org.id);
        
        return {
          id: org.id,
          name: org.name,
          slug: org.slug,
          description: org.description,
          created_at: org.created_at,
          created_by: org.created_by,
          member_count: orgMembers.length,
          listing_count: listingsData?.filter(l => l.organization_id === org.id).length || 0,
          order_count: ordersData?.filter(o => o.seller_organization_id === org.id).length || 0,
          avg_rating: ratings?.average_rating || 0,
          review_count: ratings?.total_reviews || 0,
          owner_username: ownerProfile?.username || 'Inconnu',
          owner_full_name: ownerProfile?.full_name || 'Inconnu',
          status: (org.status || 'active') as 'active' | 'suspended' | 'pending'
        };
      });

      setOrganizations(organizationsWithStats);
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les organisations: ' + error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const suspendOrganization = async (orgId: string, orgName: string) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({ status: 'suspended' })
        .eq('id', orgId);

      if (error) throw error;

      toast({
        title: 'Organisation suspendue',
        description: `L'organisation "${orgName}" a été suspendue`
      });
      
      // Mettre à jour l'état local
      setOrganizations(orgs => 
        orgs.map(org => 
          org.id === orgId ? { ...org, status: 'suspended' } : org
        )
      );
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de suspendre l\'organisation: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const activateOrganization = async (orgId: string, orgName: string) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({ status: 'active' })
        .eq('id', orgId);

      if (error) throw error;

      toast({
        title: 'Organisation réactivée',
        description: `L'organisation "${orgName}" a été réactivée`
      });
      
      setOrganizations(orgs => 
        orgs.map(org => 
          org.id === orgId ? { ...org, status: 'active' } : org
        )
      );
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de réactiver l\'organisation: ' + error.message,
        variant: 'destructive'
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default">Active</Badge>;
      case 'suspended':
        return <Badge variant="destructive">Suspendue</Badge>;
      case 'pending':
        return <Badge variant="secondary">En attente</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    if (rating < 3 && rating > 0) return 'text-red-600';
    return 'text-muted-foreground';
  };

  const filteredOrganizations = organizations.filter(org => {
    const matchesSearch = 
      org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.owner_username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.owner_full_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' || org.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    fetchOrganizations();
  }, []);

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Building2 className="w-4 h-4 mr-2" />
              Total organisations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{organizations.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              Organisations actives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {organizations.filter(o => o.status === 'active').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Package className="w-4 h-4 mr-2" />
              Annonces totales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {organizations.reduce((sum, o) => sum + o.listing_count, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              Commandes totales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {organizations.reduce((sum, o) => sum + o.order_count, 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtres */}
      <Card>
        <CardHeader>
          <CardTitle>Gestion des organisations</CardTitle>
          <CardDescription>
            Superviser et modérer les organisations d'éleveurs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Rechercher</Label>
              <Input
                placeholder="Nom organisation, propriétaire..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Statut</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="active">Actives</SelectItem>
                  <SelectItem value="suspended">Suspendues</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button onClick={fetchOrganizations} disabled={loading} className="w-full">
                {loading ? 'Actualisation...' : 'Actualiser'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tableau des organisations */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Propriétaire</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Membres</TableHead>
                <TableHead>Annonces</TableHead>
                <TableHead>Commandes</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Créée le</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrganizations.map((org) => (
                <TableRow key={org.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{org.name}</div>
                      <div className="text-sm text-muted-foreground">@{org.slug}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{org.owner_full_name}</div>
                      <div className="text-sm text-muted-foreground">@{org.owner_username}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(org.status)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {org.member_count}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Package className="w-4 h-4" />
                      {org.listing_count}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      {org.order_count}
                    </div>
                  </TableCell>
                  <TableCell>
                    {org.avg_rating > 0 ? (
                      <div className={`flex items-center gap-1 ${getRatingColor(org.avg_rating)}`}>
                        <Star className="w-4 h-4 fill-current" />
                        <span className="font-medium">{org.avg_rating.toFixed(1)}</span>
                        <span className="text-xs text-muted-foreground">({org.review_count})</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Aucun avis</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {new Date(org.created_at).toLocaleDateString('fr-FR')}
                  </TableCell>
                  <TableCell>
                     <div className="flex gap-2">
                       {org.status === 'active' ? (
                         <Button
                           size="sm"
                           variant="destructive"
                           onClick={() => suspendOrganization(org.id, org.name)}
                         >
                           <Ban className="w-3 h-3 mr-1" />
                           Suspendre
                         </Button>
                       ) : (
                         <Button
                           size="sm"
                           variant="outline"
                           className="border-green-500 text-green-600 hover:bg-green-50"
                           onClick={() => activateOrganization(org.id, org.name)}
                         >
                           <CheckCircle className="w-3 h-3 mr-1" />
                           Réintégrer
                         </Button>
                       )}
                       <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setSelectedOrg(org)}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Voir
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>{org.name}</DialogTitle>
                            <DialogDescription>
                              Détails de l'organisation et actions de modération
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Slug:</span> @{org.slug}
                              </div>
                              <div>
                                <span className="font-medium">Statut:</span> {getStatusBadge(org.status)}
                              </div>
                              <div>
                                <span className="font-medium">Propriétaire:</span> {org.owner_full_name} (@{org.owner_username})
                              </div>
                              <div>
                                <span className="font-medium">Créée le:</span> {new Date(org.created_at).toLocaleDateString('fr-FR')}
                              </div>
                              <div>
                                <span className="font-medium">Membres:</span> {org.member_count}
                              </div>
                              <div>
                                <span className="font-medium">Annonces:</span> {org.listing_count}
                              </div>
                              <div>
                                <span className="font-medium">Commandes:</span> {org.order_count}
                              </div>
                              <div>
                                <span className="font-medium">Note moyenne:</span> {org.avg_rating > 0 ? `${org.avg_rating.toFixed(1)}/5 (${org.review_count} avis)` : 'Aucun avis'}
                              </div>
                            </div>
                            
                            {org.description && (
                              <div>
                                <h4 className="font-medium mb-2">Description</h4>
                                <p className="text-sm text-muted-foreground">{org.description}</p>
                              </div>
                            )}

                            <div className="flex gap-2">
                              {org.status === 'active' ? (
                                <Button
                                  variant="destructive"
                                  onClick={() => suspendOrganization(org.id, org.name)}
                                >
                                  <Ban className="w-4 h-4 mr-2" />
                                  Suspendre
                                </Button>
                              ) : (
                                <Button
                                  onClick={() => activateOrganization(org.id, org.name)}
                                  variant="outline"
                                  className="border-green-500 text-green-600 hover:bg-green-50"
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Réintégrer
                                </Button>
                              )}
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredOrganizations.length === 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Aucune organisation trouvée</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};