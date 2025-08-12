// FILE: js/core/profileMenu.js
import { supabase } from '../supabaseClient.js';

export async function initProfileMenu(){
  const btn = document.getElementById('btnPerfil');
  const dd  = document.getElementById('perfilDropdown');
  if(!btn || !dd) return;

  // Estado de sesión + rol
  const { data: { user } } = await supabase.auth.getUser();
  let isAdmin = false;
  if(user){
    const { data: perfil } = await supabase
      .from('usuarios')
      .select('rol')
      .eq('user_id', user.id)
      .maybeSingle();
    isAdmin = (perfil?.rol === 'admin');
  }

  // Render items
  dd.innerHTML = user ? menuLoggedIn(isAdmin) : menuLoggedOut();

  // Toggle
  const open = () => { dd.classList.remove('hidden'); btn.setAttribute('aria-expanded','true'); };
  const close = () => { dd.classList.add('hidden'); btn.setAttribute('aria-expanded','false'); };
  const toggle = () => dd.classList.contains('hidden') ? open() : close();

  btn.addEventListener('click', (e)=>{ e.stopPropagation(); toggle(); });
  document.addEventListener('click', (e)=>{ if(!dd.contains(e.target) && e.target!==btn) close(); });
  document.addEventListener('keydown', (e)=>{ if(e.key==='Escape') close(); });

  // Actions
  dd.querySelector('[data-act="login"]')?.addEventListener('click', ()=>location.href='auth/login.html');
  dd.querySelector('[data-act="register"]')?.addEventListener('click', ()=>location.href='auth/registro.html');
  dd.querySelector('[data-act="perfil"]')?.addEventListener('click', ()=>location.href='perfil.html');
  dd.querySelector('[data-act="pedidos"]')?.addEventListener('click', ()=>location.href='pedidos.html'); // (si aún no existe, luego lo creamos)
  dd.querySelector('[data-act="admin"]')?.addEventListener('click', ()=>location.href='admin.html');
  dd.querySelector('[data-act="logout"]')?.addEventListener('click', async()=>{
    await supabase.auth.signOut();
    location.reload();
  });
}

function menuLoggedOut(){
  return `
    <button class="item" data-act="login">👤 Iniciar sesión</button>
    <button class="item" data-act="register">📝 Crear cuenta</button>
    <div class="sep"></div>
    <small class="hint">Accede para ver tus pedidos y perfil.</small>
  `;
}

function menuLoggedIn(isAdmin){
  return `
    <button class="item" data-act="perfil">👤 Mi perfil</button>
    <button class="item" data-act="pedidos">📦 Mis pedidos</button>
    ${isAdmin ? `<button class="item" data-act="admin">🛠️ Panel admin</button>` : ''}
    <div class="sep"></div>
    <button class="item" data-act="logout">🚪 Cerrar sesión</button>
  `;
}
