import { supabase } from './supabase';

/**
 * Validate a table number against the `tables` table.
 * Returns { tableId, tableNumber } or null if unknown/inactive.
 */
export async function validateTable(tableNumber) {
  const { data, error } = await supabase
    .from('tables')
    .select('id, table_number, is_active')
    .eq('table_number', tableNumber)
    .single();

  if (error || !data || !data.is_active) return null;
  return { tableId: data.id, tableNumber: data.table_number };
}

/**
 * Create an order via the server-side RPC.
 * Prices are looked up server-side — the browser only sends item IDs + quantities.
 * Returns the new order id or throws.
 */
export async function createOrder({ tableId, items, customerNote = '' }) {
  const { data, error } = await supabase.rpc('create_order', {
    p_table_id: tableId,
    p_items: items,
    p_customer_note: customerNote,
  });

  if (error) throw error;
  return data;
}

/**
 * Subscribe to live orders for the kitchen dashboard.
 * Calls onChange(orders) whenever orders/order_items change.
 * Returns a cleanup function.
 */
export function subscribeToOrders(onChange) {
  const ordersChannel = supabase
    .channel('kitchen-orders')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      () => onChange()
    )
    .subscribe();

  const itemsChannel = supabase
    .channel('kitchen-order-items')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'order_items' },
      () => onChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(ordersChannel);
    supabase.removeChannel(itemsChannel);
  };
}

/**
 * Fetch all orders with their items (staff only, authenticated).
 */
export async function fetchOrders() {
  const { data: orders, error: ordersErr } = await supabase
    .from('orders')
    .select('*, order_items(*, menu_items(*))')
    .order('created_at', { ascending: true });

  if (ordersErr) throw ordersErr;
  return orders || [];
}

/**
 * Update an order's status (staff only).
 */
export async function updateOrderStatus(orderId, status) {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId);

  if (error) throw error;
}

/**
 * Cancel an order (staff only).
 */
export async function cancelOrder(orderId) {
  return updateOrderStatus(orderId, 'cancelled');
}
