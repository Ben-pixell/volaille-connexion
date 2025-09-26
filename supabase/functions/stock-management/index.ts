import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface StockAction {
  action: 'correct' | 'increase' | 'decrease' | 'reset' | 'update_initial';
  listing_id: string;
  quantity?: number;
  reason?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify user is admin
    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    // Check if user is admin
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isAdmin = userRoles?.some(r => r.role === 'admin');
    if (!isAdmin) {
      throw new Error('Admin access required');
    }

    const { action, listing_id, quantity, reason }: StockAction = await req.json();

    console.log(`Stock management action: ${action} for listing ${listing_id}`, { quantity, reason });

    // Get current listing data
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('id', listing_id)
      .single();

    if (listingError || !listing) {
      throw new Error('Listing not found');
    }

    let newStock = listing.stock_available;
    let newInitialStock = listing.stock_initial;
    let movementType = 'adjustment';
    let actionDescription = '';

    switch (action) {
      case 'correct':
        // Auto-correct negative stock to 0
        newStock = Math.max(0, listing.stock_available);
        movementType = 'correction';
        actionDescription = `Correction automatique du stock négatif (${listing.stock_available} → ${newStock})`;
        break;

      case 'increase':
        if (!quantity || quantity <= 0) {
          throw new Error('Quantity must be positive for increase action');
        }
        newStock = listing.stock_available + quantity;
        movementType = 'restock';
        actionDescription = `Augmentation manuelle du stock (+${quantity})`;
        break;

      case 'decrease':
        if (!quantity || quantity <= 0) {
          throw new Error('Quantity must be positive for decrease action');
        }
        newStock = Math.max(0, listing.stock_available - quantity);
        movementType = 'adjustment';
        actionDescription = `Réduction manuelle du stock (-${quantity})`;
        break;

      case 'reset':
        newStock = listing.stock_initial;
        movementType = 'reset';
        actionDescription = `Remise à zéro du stock vers la valeur initiale (${listing.stock_initial})`;
        break;

      case 'update_initial':
        if (!quantity || quantity < 0) {
          throw new Error('Initial stock must be non-negative');
        }
        newInitialStock = quantity;
        // Keep current stock if it's reasonable, otherwise reset to new initial
        if (listing.stock_available > quantity * 2) {
          newStock = quantity;
          movementType = 'reset';
          actionDescription = `Modification du stock initial (${listing.stock_initial} → ${quantity}) avec remise à zéro`;
        } else {
          movementType = 'initial_update';
          actionDescription = `Modification du stock initial (${listing.stock_initial} → ${quantity})`;
        }
        break;

      default:
        throw new Error('Invalid action');
    }

    // Update the listing
    const { error: updateError } = await supabase
      .from('listings')
      .update({
        stock_available: newStock,
        stock_initial: newInitialStock,
        updated_at: new Date().toISOString()
      })
      .eq('id', listing_id);

    if (updateError) {
      throw new Error(`Failed to update listing: ${updateError.message}`);
    }

    // Create stock movement record
    const { error: movementError } = await supabase
      .from('stock_movements')
      .insert({
        listing_id,
        movement_type: movementType,
        quantity_change: newStock - listing.stock_available,
        previous_quantity: listing.stock_available,
        new_quantity: newStock,
        reason: reason || actionDescription,
        created_by: user.id
      });

    if (movementError) {
      console.error('Failed to create stock movement:', movementError);
    }

    // Create audit log
    const { error: auditError } = await supabase
      .from('audit_logs')
      .insert({
        user_id: user.id,
        action_type: `stock_${action}`,
        table_name: 'listings',
        record_id: listing_id,
        old_values: {
          stock_available: listing.stock_available,
          stock_initial: listing.stock_initial
        },
        new_values: {
          stock_available: newStock,
          stock_initial: newInitialStock
        },
        severity: 'info',
        metadata: {
          action,
          reason: reason || actionDescription,
          admin_action: true
        }
      });

    if (auditError) {
      console.error('Failed to create audit log:', auditError);
    }

    console.log(`Stock action completed: ${actionDescription}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: actionDescription,
        data: {
          listing_id,
          previous_stock: listing.stock_available,
          new_stock: newStock,
          previous_initial: listing.stock_initial,
          new_initial: newInitialStock
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Stock management error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
