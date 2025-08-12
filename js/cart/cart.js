import { formatPEN } from '../utils/format.js';
const STORAGE_KEY = 'crakcio:cart:v1';
const CART_KEY = 'crakcio-cart-v3';
let cart = [];

export function initCart(){
  try{ cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
  catch{ cart = []; }
}
export function getCart() {
  const items = loadCart();
  const total = items.reduce((s, it) => s + Number(it.precio||0) * Number(it.qty||1), 0);
  return { items, total: Number(total.toFixed(2)) };
}
function save(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

export function addToCart(item) {
  const items = loadCart();
  const idx = items.findIndex(x => String(x.id) === String(item.id));
  if (idx >= 0) items[idx].qty = Number(items[idx].qty||1) + Number(item.qty||1);
  else items.push({ id:item.id, nombre:item.nombre, precio:Number(item.precio||0), imagen:item.imagen, qty:Number(item.qty||1) });
  saveCart(items);
}
export function removeFromCart(id) {
  saveCart(loadCart().filter(x => String(x.id) !== String(id)));
}
export function decFromCart(id){ const p = cart.find(p=>p.id===id); if(p){ p.qty = Math.max(0, p.qty-1); if(p.qty===0) removeFromCart(id); else save(); } }
export function clearCart() { saveCart([]); }

// Delegación para botones "Agregar al carrito"
export function handleAddToCartClicks(root=document){
  root.addEventListener('click', (e)=>{
    const btn = e.target.closest('[data-add-to-cart]');
    if(!btn) return;
    const id = btn.getAttribute('data-id');
    const nombre = btn.getAttribute('data-nombre');
    const precio = Number(btn.getAttribute('data-precio')) || 0;
    const imagen = btn.getAttribute('data-imagen') || '';
    addToCart({ id, nombre, precio, imagen_url: imagen });
    // Feedback mínimo (luego: toast gamer)
    btn.disabled = true; setTimeout(()=>btn.disabled=false, 400);
    btn.textContent = '¡Agregado!'; setTimeout(()=>btn.textContent='Agregar al carrito', 900);
  });
}

// (Opcional) Resumen rápido en consola
export function debugCart(){
  const total = cart.reduce((s,p)=> s + p.precio * p.qty, 0);
  console.table(cart.map(p=>({ id:p.id, nombre:p.nombre, qty:p.qty, subtotal: formatPEN(p.precio*p.qty) })));
  console.log('Total:', formatPEN(total));
}
function loadCart() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { return []; }
}
function saveCart(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('cart:updated'));
}
window.getCart = getCart;