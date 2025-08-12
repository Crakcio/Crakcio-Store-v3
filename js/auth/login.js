// js/auth/login.js
import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase } from '../supabaseClient.js';

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

const form = document.getElementById('loginForm');
const btnLogin = document.getElementById('btnLogin');
const btnGoogle = document.getElementById('btnGoogle');
const msg = document.getElementById('msg');
const btnShow = document.getElementById('btnShow');

const ADMIN_EMAILS = ['admin@crakcio.com', 'crakcio.admin@gmail.com']; // ajusta tu lista real

function showMsg(text, type='error'){
  msg.textContent = text;
  msg.className = type === 'error' ? 'error' : 'success';
  msg.style.display = 'block';
}
function clearMsg(){ msg.style.display = 'none'; }

btnShow?.addEventListener('click', ()=>{
  const pass = form.elements['password'];
  pass.type = pass.type === 'password' ? 'text' : 'password';
  btnShow.textContent = pass.type === 'password' ? 'Mostrar' : 'Ocultar';
});

form?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  clearMsg();
  btnLogin.disabled = true; btnLogin.textContent = 'Ingresando…';

  const email = String(form.elements['email'].value||'').trim();
  const password = String(form.elements['password'].value||'').trim();

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    // Si es admin -> admin.html
    if (ADMIN_EMAILS.includes(email.toLowerCase())) {
      location.href = '../admin.html';
      return;
    }

    // Si viene de checkout, vuelve; si no, a inicio
    const from = sessionStorage.getItem('redirect_after_login') || '../index.html';
    location.replace(from);
  } catch (err) {
    console.error(err);
    showMsg('Credenciales inválidas o cuenta no verificada.');
  } finally {
    btnLogin.disabled = false; btnLogin.textContent = 'Ingresar';
  }
});

btnGoogle?.addEventListener('click', async ()=>{
  clearMsg();
  btnGoogle.disabled = true; btnGoogle.textContent = 'Abriendo Google…';
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'https://www.crakcio.com/auth/login.html', // o una página de retorno/landing
        queryParams: { access_type: 'offline', prompt: 'consent' }
      }
    });
    if (error) throw error;
  } catch (err) {
    console.error(err);
    showMsg('No pudimos iniciar con Google. Intenta nuevamente.');
    btnGoogle.disabled = false; btnGoogle.textContent = 'Continuar con Google';
  }
});

// Si ya está logueado, redirige
const { data: { user } } = await supabase.auth.getUser();
if (user) {
  const email = (user.email||'').toLowerCase();
  if (ADMIN_EMAILS.includes(email)) location.href = '../admin.html';
  else location.href = '../index.html';
}
