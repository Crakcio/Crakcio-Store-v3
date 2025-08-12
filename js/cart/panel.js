import { getCart, addToCart, decFromCart, removeFromCart, clearCart } from './cart.js';
import { formatPEN } from '../utils/format.js';
import { beginCheckout } from './checkout.js';

const $ = s => document.querySelector(s);
const itemsEl = document.getElementById('cart-items');
const totalEl = document.getElementById('cart-total');

export function mountCartPanel(){
  const overlay = $('#cart-overlay');
  const panel = $('#cart-panel');
  const closeBtn = $('#cartClose');
  const clearBtn = $('#cartClear');
  const checkoutBtn = $('#cartCheckout');
renderCart();
  if(!overlay || !panel) return;
  overlay.addEventListener('click', closeCart);
  closeBtn?.addEventListener('click', closeCart);
  clearBtn?.addEventListener('click', ()=>{ clearCart(); renderCart(); });
  checkoutBtn?.addEventListener('click', () => beginCheckout({ onDone: closeCart }));

  // render inicial + delegación de clicks

  panel.addEventListener('click', onClickItem);
}

export function openCart(){
  document.body.classList.add('cart-open');
  $('#cart-overlay')?.classList.remove('hidden');
  $('#cart-panel')?.classList.remove('hidden');
  renderCart();
}
export function closeCart(){
  document.body.classList.remove('cart-open');
  $('#cart-overlay')?.classList.add('hidden');
  $('#cart-panel')?.classList.add('hidden');
  renderCart();
}

function onClickItem(e){
  const btn = e.target.closest('[data-act]');
  if(!btn) return;
  const id = btn.getAttribute('data-id');
  if(btn.dataset.act==='inc'){ addToCart({ id }); }
  if(btn.dataset.act==='dec'){ decFromCart(id); }
  if(btn.dataset.act==='del'){ removeFromCart(id); }
  renderCart();
}

function renderCart() {
  const { items, total } = getCart();
  itemsEl.innerHTML = items.map(it => `
    <div class="cart-row">
      ${it.imagen ? `<img src="${it.imagen}" alt="${it.nombre}" />` : ''}
      <div class="col">
        <div class="name">${it.nombre}</div>
        <div class="muted">x${it.qty}</div>
      </div>
      <div class="col end">${formatPEN(it.precio)}</div>
      <button class="icon-btn" data-remove="${it.id}">✕</button>
    </div>
  `).join('') || `<div class="empty">Tu carrito está vacío</div>`;
  totalEl.textContent = formatPEN(total);

  itemsEl.querySelectorAll('[data-remove]').forEach(b=>{
    b.addEventListener('click', ()=>{ removeFromCart(b.dataset.remove); });
  });
}
document.getElementById('cartClear')?.addEventListener('click', clearCart);
document.getElementById('cartCheckout')?.addEventListener('click', beginCheckout);
window.addEventListener('cart:updated', renderCart);

function rowHTML(p){
  const img = p.imagen_url || 'images/products/placeholder.png';
  return `
    <div class="cart-item">
      <img src="${img}" alt="${escapeHtml(p.nombre||'Producto')}" />
      <div>
        <h4>${escapeHtml(p.nombre||'Producto')}</h4>
        <div class="price">${formatPEN(p.precio||0)}</div>
      </div>
      <div>
        <div class="qty">
          <button data-act="dec" data-id="${p.id}">➖</button>
          <span>${p.qty||1}</span>
          <button data-act="inc" data-id="${p.id}">➕</button>
        </div>
        <div style="text-align:right;margin-top:6px">
          <button class="btn-ghost" data-act="del" data-id="${p.id}">❌</button>
        </div>
      </div>
    </div>
  `;
}
function emptyHTML(){
  return `<div style="text-align:center;color:var(--txt-2);padding:24px">Tu carrito está vacío.</div>`;
}
function escapeHtml(s=''){ return s.replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }
