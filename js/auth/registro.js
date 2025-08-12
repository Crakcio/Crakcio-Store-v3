import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase } from '../supabaseClient.js';

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

const form = document.getElementById('signupForm');
const btn = document.getElementById('btnSignup');
const btnG = document.getElementById('btnGoogle');
const msg = document.getElementById('msg');
const btnShow1 = document.getElementById('btnShow1');
const btnShow2 = document.getElementById('btnShow2');

function show(type, text){
  msg.textContent = text;
  msg.className = type === 'success' ? 'success' : 'error';
  msg.style.display = 'block';
}
function clearMsg(){ msg.style.display = 'none'; }

btnShow1?.addEventListener('click', ()=>{
  const p = form.elements['password'];
  p.type = p.type === 'password' ? 'text' : 'password';
  btnShow1.textContent = p.type === 'password' ? 'Mostrar' : 'Ocultar';
});
btnShow2?.addEventListener('click', ()=>{
  const p = form.elements['password2'];
  p.type = p.type === 'password' ? 'text' : 'password';
  btnShow2.textContent = p.type === 'password' ? 'Mostrar' : 'Ocultar';
});

form?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  clearMsg();
  btn.disabled = true; btn.textContent = 'Creando…';

  const nombre = String(form.elements['nombre'].value||'').trim();
  const email = String(form.elements['email'].value||'').trim();
  const telefono = String(form.elements['telefono'].value||'').trim();
  const password = String(form.elements['password'].value||'').trim();
  const password2 = String(form.elements['password2'].value||'').trim();
  if(password !== password2){ show('error','Las contraseñas no coinciden.'); btn.disabled=false; btn.textContent='Crear cuenta'; return; }
  if(!document.getElementById('terms').checked){ show('error','Debes aceptar los Términos y Políticas.'); btn.disabled=false; btn.textContent='Crear cuenta'; return; }

  try {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: { nombre, telefono },
        emailRedirectTo: `${location.origin}/auth/login.html`
      }
    });
    if (error) throw error;

    // Crear/upsert perfil en nuestra tabla (por si queremos tenerlo listo)
    const userId = data.user?.id;
    if (userId) {
      await supabase.from('usuarios').upsert({
        user_id: userId,
        nombre,
        telefono
      }, { onConflict: 'user_id' });
    }

    show('success','Cuenta creada. Revisa tu correo para confirmar.');
  } catch (err) {
    console.error(err);
    show('error','No pudimos crear tu cuenta. Intenta nuevamente.');
  } finally {
    btn.disabled = false; btn.textContent = 'Crear cuenta';
  }
});

btnG?.addEventListener('click', async ()=>{
  clearMsg();
  btnG.disabled = true; btnG.textContent = 'Abriendo Google…';
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${location.origin}/index.html`,
        queryParams: { access_type: 'offline', prompt: 'consent' }
      }
    });
    if (error) throw error;
  } catch (err) {
    console.error(err);
    show('error','No pudimos continuar con Google.');
    btnG.disabled = false; btnG.textContent = 'Registrarme con Google';
  }
});

// Si ya está logueado, fuera
const { data: { user } } = await supabase.auth.getUser();
if (user) location.href = '../index.html';
