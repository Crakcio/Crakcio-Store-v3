import { supabase } from '../supabaseClient.js';

export async function createOrderWithDetails({ cliente, metodo_pago, items }) {
  const { data: { user } } = await supabase.auth.getUser();
  const user_id = user?.id || null;

  const { data, error } = await supabase.rpc('place_order', {
    p_user_id: user_id,
    p_cliente: cliente,
    p_metodo_pago: metodo_pago,
    p_items: items.map(it => ({
      id: it.id,
      qty: it.qty || 1,
      precio: it.precio
    }))
  });

  if (error) { console.error(error); return null; }
  return { id: data, total: items.reduce((s,i)=>s+(i.precio*(i.qty||1)),0), metodo_pago };
}
