import { supabase } from '../supabaseClient.js';

export async function getUserProfile(userId){
  const { data, error } = await supabase
    .from('usuarios')
    .select('user_id, nombre, telefono, direccion, rol')
    .eq('user_id', userId)
    .single();
  if(error){ console.warn('getUserProfile', error.message); return null; }
  return data;
}