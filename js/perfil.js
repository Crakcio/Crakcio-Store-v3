import { applySavedTheme, toggleTheme } from './core/theme.js';
import { supabase } from './supabaseClient.js';
import { initCart, handleAddToCartClicks } from './cart/cart.js';
import { mountCartPanel, openCart } from './cart/panel.js';
import { initProfileMenu } from './core/profileMenu.js'

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('year').textContent = new Date().getFullYear();

initCart();
mountCartPanel();
handleAddToCartClicks(document);
document.getElementById('btnCarrito')?.addEventListener('click', openCart);

// Auth guard + carga perfil
const { data: { user } } = await supabase.auth.getUser();
if(!user){ window.location.href = 'auth/login.html'; }

const form = document.getElementById('formPerfil');
await loadProfile();

form.addEventListener('submit', async(e)=>{
  e.preventDefault();
  const fd = new FormData(form);
  const payload = {
    user_id: user.id,
    nombre: (fd.get('nombre')||'').toString().trim(),
    telefono: (fd.get('telefono')||'').toString().trim(),
    direccion: (fd.get('direccion')||'').toString().trim(),
  };

  const { error } = await supabase
    .from('usuarios')
    .upsert(payload, { onConflict: 'user_id' });
  if(error){ alert('No se pudo guardar.'); return; }
  alert('Perfil guardado ✔');
});

document.getElementById('btnLogout')?.addEventListener('click', async()=>{
  await supabase.auth.signOut();
  window.location.href = 'index.html';
});

async function loadProfile(){
  const { data, error } = await supabase
    .from('usuarios')
    .select('nombre, telefono, direccion')
    .eq('user_id', user.id)
    .maybeSingle();
  if(error){ console.warn(error); return; }
  if(data){
    form.nombre.value = data.nombre || '';
    form.telefono.value = data.telefono || '';
    form.direccion.value = data.direccion || '';
  }
}
