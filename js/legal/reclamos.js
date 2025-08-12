import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase } from '../supabaseClient.js';

applySavedTheme();
document.getElementById('year').textContent = new Date().getFullYear();

document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

const form = document.getElementById('formReclamo');
const confirmMsg = document.getElementById('confirmMsg');

// Prefill si el usuario está logueado
const { data: { user } } = await supabase.auth.getUser();
if (user) {
  const { data: perfil } = await supabase
    .from('usuarios')
    .select('nombre, telefono')
    .eq('user_id', user.id)
    .maybeSingle();
  form.elements['nombre'].value = perfil?.nombre || '';
  form.elements['telefono'].value = perfil?.telefono || '';
  form.elements['email'].value = user.email || '';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const payload = {
    user_id: user?.id || null,
    nombre: String(fd.get('nombre')||'').trim(),
    email: String(fd.get('email')||'').trim(),
    telefono: String(fd.get('telefono')||'').trim(),
    tipo: String(fd.get('tipo')||'').trim(),
    detalle: String(fd.get('detalle')||'').trim(),
  };
  if (!payload.nombre || !payload.email || !payload.tipo || !payload.detalle) {
    alert('Completa todos los campos obligatorios.');
    return;
  }

  const { error } = await supabase.from('reclamos').insert([payload]);
  if (error) {
    console.error(error);
    alert('No se pudo enviar tu registro. Intenta nuevamente.');
    return;
  }
  form.reset();
  confirmMsg.textContent = '¡Gracias! Tu registro fue enviado correctamente. Código de seguimiento enviado a tu correo.';
});