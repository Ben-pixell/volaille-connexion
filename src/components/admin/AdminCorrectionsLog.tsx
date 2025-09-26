import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FileText, Clock, Eye, Download, RefreshCw, Search, Filter, FileSpreadsheet, FileImage, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import type { AdminCorrection } from '@/hooks/useAdmin';

interface AdminCorrectionsLogProps {
  corrections: AdminCorrection[];
  onRefresh: () => void;
  loading: boolean;
}

export const AdminCorrectionsLog = ({ corrections, onRefresh, loading }: AdminCorrectionsLogProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [selectedCorrection, setSelectedCorrection] = useState<AdminCorrection | null>(null);
  const { toast } = useToast();
  const getCorrectionTypeBadge = (type: string) => {
    const typeConfig = {
      stock_reinject: { label: 'Réinjection de stock', variant: 'default' as const },
      status_correction: { label: 'Correction de statut', variant: 'secondary' as const },
      order_history_update: { label: 'Mise à jour historique', variant: 'outline' as const },
    };

    return typeConfig[type as keyof typeof typeConfig] || { 
      label: type, 
      variant: 'secondary' as const 
    };
  };

  const formatChanges = (previous: any, newValues: any) => {
    if (!previous || !newValues) return 'N/A';

    const changes = [];
    
    if (previous.status !== newValues.status) {
      changes.push(`Statut: ${previous.status} → ${newValues.status}`);
    }
    
    if (newValues.stock_adjustment) {
      changes.push(`Stock: +${newValues.stock_adjustment} unités`);
    }

    return changes.length > 0 ? changes.join(', ') : 'Aucun changement détaillé';
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Commande', 'Type', 'Raison', 'Modifications', 'Commentaire'];
    const csvContent = [
      headers.join(','),
      ...filteredCorrections.map(correction => {
        const changes = formatChanges(correction.previous_values, correction.new_values);
        return [
          format(new Date(correction.created_at), 'dd/MM/yyyy HH:mm:ss'),
          correction.order_id.slice(0, 8),
          getCorrectionTypeBadge(correction.correction_type).label,
          `"${correction.reason}"`,
          `"${changes}"`,
          `"${correction.internal_comment || ''}"`
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `corrections_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Export CSV réussi',
      description: 'Le journal des corrections a été exporté en CSV'
    });
  };

  const exportToExcel = () => {
    const data = filteredCorrections.map(correction => ({
      Date: format(new Date(correction.created_at), 'dd/MM/yyyy HH:mm:ss'),
      Commande: correction.order_id.slice(0, 8),
      Type: getCorrectionTypeBadge(correction.correction_type).label,
      Raison: correction.reason,
      Modifications: formatChanges(correction.previous_values, correction.new_values),
      Commentaire: correction.internal_comment || '',
      'ID Complet': correction.order_id,
      'Valeurs Précédentes': JSON.stringify(correction.previous_values),
      'Nouvelles Valeurs': JSON.stringify(correction.new_values)
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Corrections');
    
    // Ajuster la largeur des colonnes
    const colWidths = [
      { wch: 20 }, // Date
      { wch: 15 }, // Commande
      { wch: 25 }, // Type
      { wch: 40 }, // Raison
      { wch: 40 }, // Modifications
      { wch: 30 }, // Commentaire
      { wch: 40 }, // ID Complet
      { wch: 50 }, // Valeurs Précédentes
      { wch: 50 }  // Nouvelles Valeurs
    ];
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `corrections_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);

    toast({
      title: 'Export Excel réussi',
      description: 'Le journal des corrections a été exporté en Excel'
    });
  };

  const exportToPDF = () => {
    const pdf = new jsPDF('l', 'mm', 'a4'); // Format paysage
    
    // Titre
    pdf.setFontSize(16);
    pdf.text('Journal des Corrections Administratives', 20, 20);
    
    // Date de génération
    pdf.setFontSize(10);
    pdf.text(`Généré le ${format(new Date(), 'dd/MM/yyyy à HH:mm')}`, 20, 30);
    pdf.text(`${filteredCorrections.length} correction(s) exportée(s)`, 20, 36);
    
    // En-têtes du tableau
    let yPos = 50;
    const headers = ['Date', 'Commande', 'Type', 'Raison'];
    const colWidths = [40, 25, 50, 150];
    let xPos = 20;
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    headers.forEach((header, index) => {
      pdf.text(header, xPos, yPos);
      xPos += colWidths[index];
    });
    
    // Ligne de séparation
    yPos += 5;
    pdf.line(20, yPos, 285, yPos);
    yPos += 5;
    
    // Données
    pdf.setFont('helvetica', 'normal');
    filteredCorrections.forEach((correction, index) => {
      if (yPos > 190) { // Nouvelle page si nécessaire
        pdf.addPage();
        yPos = 20;
        
        // Répéter les en-têtes
        pdf.setFont('helvetica', 'bold');
        xPos = 20;
        headers.forEach((header, index) => {
          pdf.text(header, xPos, yPos);
          xPos += colWidths[index];
        });
        yPos += 5;
        pdf.line(20, yPos, 285, yPos);
        yPos += 5;
        pdf.setFont('helvetica', 'normal');
      }
      
      xPos = 20;
      const rowData = [
        format(new Date(correction.created_at), 'dd/MM/yy HH:mm'),
        correction.order_id.slice(0, 8),
        getCorrectionTypeBadge(correction.correction_type).label,
        correction.reason.length > 60 ? correction.reason.slice(0, 60) + '...' : correction.reason
      ];
      
      rowData.forEach((data, colIndex) => {
        pdf.text(data, xPos, yPos);
        xPos += colWidths[colIndex];
      });
      
      yPos += 6;
      
      // Ligne de séparation légère
      if ((index + 1) % 5 === 0) {
        pdf.setDrawColor(200, 200, 200);
        pdf.line(20, yPos, 285, yPos);
        yPos += 2;
      }
    });
    
    pdf.save(`corrections_${format(new Date(), 'yyyy-MM-dd')}.pdf`);

    toast({
      title: 'Export PDF réussi',
      description: 'Le journal des corrections a été exporté en PDF'
    });
  };

  const filteredCorrections = useMemo(() => {
    return corrections.filter(correction => {
      const matchesSearch = 
        correction.order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        correction.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
        correction.correction_type.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = typeFilter === 'all' || correction.correction_type === typeFilter;

      const matchesDate = (() => {
        if (dateFilter === 'all') return true;
        const correctionDate = new Date(correction.created_at);
        const now = new Date();
        
        switch (dateFilter) {
          case 'today':
            return correctionDate.toDateString() === now.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return correctionDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return correctionDate >= monthAgo;
          default:
            return true;
        }
      })();

      return matchesSearch && matchesType && matchesDate;
    });
  }, [corrections, searchTerm, typeFilter, dateFilter]);

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <FileText className="w-4 h-4 mr-2" />
              Total corrections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{corrections.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Aujourd'hui
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {corrections.filter(c => new Date(c.created_at).toDateString() === new Date().toDateString()).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Corrections de statut
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {corrections.filter(c => c.correction_type === 'status_correction').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Réinjections stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {corrections.filter(c => c.correction_type === 'stock_reinject').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtres et actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Journal des Corrections
          </CardTitle>
          <CardDescription>
            Historique complet de toutes les corrections administratives avec traçabilité
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Search className="w-4 h-4" />
                Rechercher
              </Label>
              <Input
                placeholder="Commande, raison, type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Type de correction
              </Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les types</SelectItem>
                  <SelectItem value="status_correction">Correction de statut</SelectItem>
                  <SelectItem value="stock_reinject">Réinjection de stock</SelectItem>
                  <SelectItem value="order_history_update">Mise à jour historique</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Période</Label>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les dates</SelectItem>
                  <SelectItem value="today">Aujourd'hui</SelectItem>
                  <SelectItem value="week">Cette semaine</SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button onClick={onRefresh} disabled={loading} variant="outline" className="flex-1">
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualiser
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="outline" 
                    disabled={corrections.length === 0}
                    className="min-w-[120px]"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={exportToCSV} disabled={corrections.length === 0}>
                    <FileText className="w-4 h-4 mr-2" />
                    Export CSV
                    {filteredCorrections.length > 0 && filteredCorrections.length !== corrections.length && 
                      ` (${filteredCorrections.length})`}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToExcel} disabled={corrections.length === 0}>
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    Export Excel
                    {filteredCorrections.length > 0 && filteredCorrections.length !== corrections.length && 
                      ` (${filteredCorrections.length})`}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToPDF} disabled={corrections.length === 0}>
                    <FileImage className="w-4 h-4 mr-2" />
                    Export PDF
                    {filteredCorrections.length > 0 && filteredCorrections.length !== corrections.length && 
                      ` (${filteredCorrections.length})`}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tableau des corrections */}
      <Card>
        <CardContent className="p-0">

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Commande</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Raison</TableHead>
              <TableHead>Modifications</TableHead>
              <TableHead>Commentaire</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCorrections.map((correction) => {
              const typeBadge = getCorrectionTypeBadge(correction.correction_type);
              const changes = formatChanges(correction.previous_values, correction.new_values);

              return (
                <TableRow key={correction.id}>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(correction.created_at), 'dd MMM yyyy', { locale: fr })}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(correction.created_at), 'HH:mm:ss')}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {correction.order_id.slice(0, 8)}...
                  </TableCell>
                  <TableCell>
                    <Badge variant={typeBadge.variant}>
                      {typeBadge.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs">
                      <p className="text-sm">{correction.reason}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-mono bg-gray-50 p-2 rounded max-w-xs">
                      {changes}
                    </div>
                  </TableCell>
                  <TableCell>
                    {correction.internal_comment ? (
                      <div className="text-sm text-gray-600 max-w-xs">
                        {correction.internal_comment}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSelectedCorrection(correction)}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Détails
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Détails de la correction</DialogTitle>
                          <DialogDescription>
                            Correction effectuée le {format(new Date(correction.created_at), 'dd MMMM yyyy à HH:mm', { locale: fr })}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="font-semibold">ID Commande</Label>
                              <p className="font-mono text-sm bg-gray-100 p-2 rounded">{correction.order_id}</p>
                            </div>
                            <div>
                              <Label className="font-semibold">Type de correction</Label>
                              <div className="mt-1">
                                <Badge variant={getCorrectionTypeBadge(correction.correction_type).variant}>
                                  {getCorrectionTypeBadge(correction.correction_type).label}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div>
                            <Label className="font-semibold">Raison</Label>
                            <p className="text-sm bg-gray-50 p-3 rounded mt-1">{correction.reason}</p>
                          </div>

                          {correction.internal_comment && (
                            <div>
                              <Label className="font-semibold">Commentaire interne</Label>
                              <p className="text-sm bg-gray-50 p-3 rounded mt-1">{correction.internal_comment}</p>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="font-semibold">Valeurs précédentes</Label>
                              <pre className="text-xs bg-red-50 p-3 rounded mt-1 overflow-auto">
                                {JSON.stringify(correction.previous_values, null, 2)}
                              </pre>
                            </div>
                            <div>
                              <Label className="font-semibold">Nouvelles valeurs</Label>
                              <pre className="text-xs bg-green-50 p-3 rounded mt-1 overflow-auto">
                                {JSON.stringify(correction.new_values, null, 2)}
                              </pre>
                            </div>
                          </div>

                          <div className="pt-4 border-t">
                            <Label className="font-semibold">Résumé des modifications</Label>
                            <p className="text-sm font-mono bg-blue-50 p-3 rounded mt-1">
                              {formatChanges(correction.previous_values, correction.new_values)}
                            </p>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {filteredCorrections.length === 0 && corrections.length > 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Search className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucune correction trouvée</p>
            <p className="text-sm">Essayez de modifier vos filtres de recherche</p>
          </div>
        )}

        {corrections.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">Aucune correction enregistrée</p>
            <p className="text-sm">Les corrections administratives apparaîtront ici</p>
          </div>
        )}
        </CardContent>
      </Card>
    </div>
  );
};