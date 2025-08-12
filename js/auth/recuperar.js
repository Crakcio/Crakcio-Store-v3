import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase } from '../supabaseClient.js';

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

const form = document.getElementById('recoverForm');
const btn = document.getElementById('btnSend');
const msg = document.getElementById('msg');

function show(type, text){
  msg.textContent = text;
  msg.className = type === 'success' ? 'success' : 'error';
  msg.style.display = 'block';
}

form?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  msg.style.display = 'none';
  btn.disabled = true; btn.textContent = 'Enviando…';
  const email = String(form.elements['email'].value||'').trim();

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // Esta URL debe estar permitida en Auth > URL de redirección
      redirectTo: `${location.origin}/auth/login.html`
    });
    if (error) throw error;
    show('success','Revisa tu correo para continuar con el restablecimiento.');
  } catch (err) {
    console.error(err);
    show('error','No pudimos enviar el enlace. Intenta nuevamente.');
  } finally {
    btn.disabled = false; btn.textContent = 'Enviar enlace';
  }
});
