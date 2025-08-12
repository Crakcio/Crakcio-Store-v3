// FILE: js/cart/checkout.js
import { supabase } from '../supabaseClient.js';
import { getCart } from './cart.js';
// ====== Perfil (validación) ======
async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) console.warn('auth.getUser error', error);
  return user || null;
}

export async function getProfileOrNull() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('usuarios')
    .select('nombre, telefono, direccion')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) { console.warn('profile select error', error); return null; }
  return data || null;
}

export function isProfileComplete(p) {
  const ok = (v) => typeof v === 'string' && v.trim().length > 0;
  return !!p && ok(p.nombre) && ok(p.telefono) && ok(p.direccion);
}

export async function ensureProfileRow() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('usuarios')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) { console.warn('ensure profile error', error); return null; }
  if (!data) {
    const { error: upErr } = await supabase
      .from('usuarios')
      .upsert({ user_id: user.id }, { onConflict: 'user_id' });
    if (upErr) console.warn('ensure profile upsert error', upErr);
  }
}

async function requireProfileOrRedirect() {
  const user = await getCurrentUser();
  if (!user) {
    const goLogin = confirm('Necesitas iniciar sesión para comprar. ¿Ir a Iniciar sesión?');
    if (goLogin) window.location.href = 'auth/login.html';
    return false;
  }

  await ensureProfileRow();
  const profile = await getProfileOrNull();
  if (isProfileComplete(profile)) return true;

  const goPerfil = confirm('Para continuar, completa tu perfil (nombre, teléfono y dirección). ¿Ir ahora al perfil?');
  if (goPerfil) window.location.href = 'perfil.html';
  return false;
}

// ====== Carrito (lectura segura del LS para no depender de otras APIs) ======
// Reemplaza la función readCart() en js/cart/checkout.js por esta:

function readCart() {
  // 1) Intenta usar la API del carrito si existe (mejor fuente de verdad)
  if (typeof window.getCart === 'function') {
    const { items = [], total = 0 } = window.getCart() || {};
    return { items: Array.isArray(items) ? items : [], total: Number(total || 0) };
  }

  // 2) Intentar claves y formas comunes
  const candidateKeys = [
    'crakcio-cart',
    'crakcio:cart',
    'crakcio_cart',
    'cart',
    'cart:v1',
    'crakcio:cart:v1'
  ];

  for (const key of candidateKeys) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const data = JSON.parse(raw);

      // Formato A: array directo
      if (Array.isArray(data)) {
        const total = data.reduce((s, it) => s + Number(it.precio || 0) * Number(it.qty || 1), 0);
        return { items: data, total: Number(total.toFixed(2)) };
      }

      // Formato B: objeto { items, total? }
      if (data && Array.isArray(data.items)) {
        const total =
          typeof data.total === 'number'
            ? data.total
            : data.items.reduce((s, it) => s + Number(it.precio || 0) * Number(it.qty || 1), 0);
        return { items: data.items, total: Number(Number(total).toFixed(2)) };
      }
    } catch { /* sigue probando */ }
  }

  // 3) Heurística: buscar cualquier entrada tipo carrito en localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (!/cart|crakcio/i.test(k)) continue; // solo llaves sospechosas
    try {
      const data = JSON.parse(localStorage.getItem(k) || 'null');
      if (Array.isArray(data)) {
        const total = data.reduce((s, it) => s + Number(it.precio || 0) * Number(it.qty || 1), 0);
        return { items: data, total: Number(total.toFixed(2)) };
      }
      if (data && Array.isArray(data.items)) {
        const total =
          typeof data.total === 'number'
            ? data.total
            : data.items.reduce((s, it) => s + Number(it.precio || 0) * Number(it.qty || 1), 0);
        return { items: data.items, total: Number(Number(total).toFixed(2)) };
      }
    } catch { /* ignorar */ }
  }

  // 4) Nada encontrado
  return { items: [], total: 0 };
}


// ====== Puente con tu flujo de pago existente ======
function openSelectorDePago({ total, items }) {
  // 1) Si ya tienes un selector global (el “Modal Gamer de Pago”), úsalo:
  if (typeof window.openPaymentSelector === 'function') {
    window.openPaymentSelector({ total, items });
    return true;
  }
  // 2) Si existen modales específicos:
  if (typeof window.openYapeModal === 'function' || typeof window.openPlinModal === 'function') {
    // fallback: preguntar método
    const metodo = prompt('Método de pago: escribe "yape" o "plin"').trim().toLowerCase();
    if (metodo === 'yape' && typeof window.openYapeModal === 'function') {
      window.openYapeModal({ total, items });
      return true;
    }
    if (metodo === 'plin' && typeof window.openPlinModal === 'function') {
      window.openPlinModal({ total, items });
      return true;
    }
  }
  alert('No encontré el selector de pago. Revisa js/payments/*.js o el modal de pagos.');
  return false;
}

// ====== Handler principal ======
async function onCheckoutClick() {
  // 1) Validar perfil
  const ok = await requireProfileOrRedirect();
  if (!ok) return;

  // 2) Leer carrito
  const { items, total } = getCart();
  if (!items.length) {
    alert('Tu carrito está vacío.');
    return;
  }

  // 3) Abrir selector de pago (tu flujo existente)
  openSelectorDePago({ total, items });

  // (Opcional) si luego creamos el pedido via RPC, lo conectamos aquí.
}

// ====== Auto-montaje ======
const btnCheckout = document.getElementById('cartCheckout');
if (btnCheckout) {
  btnCheckout.removeEventListener?.('__ck', onCheckoutClick); // por si recargas módulos en dev
  btnCheckout.addEventListener('click', onCheckoutClick);
  // marca para evitar duplicar listeners en HMR
  btnCheckout.addEventListener('__ck', onCheckoutClick, { once: true });
}
export { onCheckoutClick };
// al final de checkout.js
export { onCheckoutClick as beginCheckout };
