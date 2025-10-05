# 🔒 Accès Sécurisé aux Transactions de Paiement

## ⚠️ IMPORTANT : Règles d'Accès

La table `payment_transactions` contient des données financières ultra-sensibles et son accès est strictement contrôlé.

### Pour les Utilisateurs Normaux

✅ **Accès autorisé** : Via SELECT direct avec RLS
```typescript
const { data } = await supabase
  .from('payment_transactions')
  .select('*')
  .eq('user_id', user.id); // Autorisé uniquement pour ses propres transactions
```

### Pour les Administrateurs

❌ **INTERDIT** : Accès direct via SELECT
```typescript
// ❌ CECI NE FONCTIONNERA PAS - Bloqué par RLS
const { data } = await supabase
  .from('payment_transactions')
  .select('*');
```

✅ **REQUIS** : Utiliser les fonctions RPC avec audit automatique

#### 1. Voir une transaction spécifique
```typescript
const { data } = await supabase.rpc('admin_view_payment_transaction', {
  p_transaction_id: 'uuid-here',
  p_access_reason: 'Vérification suite à réclamation client #1234'
});
```

#### 2. Lister les transactions avec filtres
```typescript
const { data } = await supabase.rpc('admin_list_payment_transactions', {
  p_user_id: 'uuid-here', // optionnel
  p_status: 'pending',    // optionnel
  p_limit: 50,           // optionnel, défaut: 50
  p_access_reason: 'Audit mensuel des paiements en attente'
});
```

## 🔍 Audit Automatique

**Chaque accès admin génère automatiquement :**
- ✅ Une entrée dans `audit_logs` avec niveau "high"
- ✅ Une alerte de sécurité dans `security_alerts`
- ✅ Enregistrement de la raison d'accès
- ✅ Horodatage et IP si disponible

## 🚨 Détection d'Abus

Le système détecte automatiquement les comportements suspects :
- ⚠️ Plus de 10 accès en 5 minutes → Alerte de sécurité générée
- 🔒 Tous les accès sont tracés et peuvent être audités

## 📊 Données Protégées

Les champs ultra-sensibles suivants **ne sont JAMAIS exposés** via les fonctions admin :
- `paystack_reference` : Référence interne Paystack
- `paystack_authorization_code` : Code d'autorisation
- `metadata` (filtré) : Peut contenir des données sensibles

## 🛠️ Pour les Développeurs

### Hook React Existant
Le hook `usePaystack` est sécurisé pour les utilisateurs normaux :
```typescript
const { transactions, fetchTransactions } = usePaystack();
```

### Composant Admin
Le composant `AdminPaymentValidation` utilise maintenant les fonctions sécurisées :
```typescript
// Mise à jour automatique pour utiliser admin_list_payment_transactions()
// avec audit logging obligatoire
```

## 📝 Exemple Complet

```typescript
// Dans un composant admin
const viewTransaction = async (transactionId: string) => {
  try {
    const { data, error } = await supabase.rpc(
      'admin_view_payment_transaction',
      {
        p_transaction_id: transactionId,
        p_access_reason: 'Support client - Ticket #5678'
      }
    );
    
    if (error) throw error;
    
    // data contient la transaction SANS les champs ultra-sensibles
    console.log(data);
  } catch (error) {
    console.error('Accès refusé ou erreur:', error);
  }
};
```

## 🔐 Sécurité en Profondeur

1. **RLS (Row Level Security)** : Première ligne de défense
2. **Politique RESTRICTIVE** : Bloque l'accès direct admin
3. **Fonctions avec SECURITY DEFINER** : Audit obligatoire
4. **Alertes automatiques** : Détection d'abus
5. **Raison obligatoire** : Accountability

## ⚖️ Conformité

Ce système respecte les bonnes pratiques de :
- 🔒 Protection des données financières
- 📋 Traçabilité des accès (audit trail)
- 🚨 Détection d'anomalies
- 🔐 Principe du moindre privilège
- 📊 Séparation des responsabilités

---

**Date de mise en place** : Janvier 2025  
**Version** : 1.0  
**Responsable** : Équipe Sécurité Easy-Volaille
