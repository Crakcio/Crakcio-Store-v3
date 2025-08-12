import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase } from '../supabaseClient.js';

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

const form = document.getElementById('formReset');
const info = document.getElementById('resetInfo');

// Cuando el usuario llega desde el email, Supabase coloca un access_token en el hash
const hash = new URLSearchParams(location.hash.replace('#',''));
const access_token = hash.get('access_token');
if(!access_token){
  info.textContent = 'Enlace inválido o expirado. Vuelve a solicitar la recuperación.';
}

form.addEventListener('submit', async(e)=>{
  e.preventDefault();
  const fd = new FormData(form);
  const password = String(fd.get('password')||'');
  const { error } = await supabase.auth.updateUser({ password });
  if(error){ alert(error.message || 'No se pudo cambiar la contraseña'); return; }
  alert('Contraseña actualizada. Ya puedes ingresar.');
  window.location.href = './login.html';
});