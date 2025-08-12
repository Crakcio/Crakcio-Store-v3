import { supabase } from '../supabaseClient.js';
import { getUserProfile } from '../api/users.js';

export async function ensureCompleteProfile(){
  const { data: { user } } = await supabase.auth.getUser();
  if(!user){ window.location.href = 'login.html'; return null; }
  const profile = await getUserProfile(user.id);
  if(!profile?.nombre || !profile?.telefono || !profile?.direccion){
    alert('Para comprar, completa tu perfil (nombre, teléfono y dirección).');
    window.location.href = 'perfil.html';
    return null;
  }
  return profile;
}