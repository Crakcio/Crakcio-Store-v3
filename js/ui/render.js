// FILE: js/ui/render.js
import { formatPEN } from '../utils/format.js';

const PLACEHOLDER_IMG = 'images/products/placeholder.png';

// Renderiza un grid de productos (con flip si hay descripción)
export function renderGrid(selector, products = []) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return;

  el.innerHTML = products.map(cardHTML).join('');
  enableCardFlip(el);
}

// --------- Card HTML ---------
function cardHTML(p) {
  const out = Number(p.stock ?? 0) <= 0 || p.activo === false;
  const img = p.imagen_url || PLACEHOLDER_IMG;
  const hasDesc = !!(p.descripcion && String(p.descripcion).trim());

  const front = `
  <div class="card-media">
    <img src="${img}" alt="${escapeAttr(p.nombre||'Producto')}" />
    ${out ? '<span class="badge badge-out">Sin stock</span>' : ''}
  </div>
  <h3>${escapeHTML(p.nombre||'Producto')}</h3>
  <div class="price">${formatPEN(Number(p.precio||0))}</div>
  <button class="btn" ${out ? 'disabled aria-disabled="true"' : ''}
    data-add-to-cart
    data-id="${escapeAttr(p.id)}"
    data-nombre="${escapeAttr(p.nombre||'Producto')}"
    data-precio="${Number(p.precio||0)}"
    data-imagen="${escapeAttr(img)}">Agregar al carrito</button>
`;

  if (!hasDesc) {
    // Sin descripción: card normal con tooltip del nombre
    return `
      <article class="card" title="${escapeAttr(p.nombre || 'Producto')}" aria-label="Producto: ${escapeAttr(p.nombre || 'Producto')}">
        ${front}
      </article>
    `;
  }

  // Con descripción: card con flip 3D
  return `
    <article class="card flip" aria-label="Producto: ${escapeAttr(p.nombre || 'Producto')}">
      <div class="card-inner">
        <div class="card-face card-front">
          ${front}
        </div>
        <div class="card-face card-back">
          <div>
            <h4>${escapeHTML(p.nombre || 'Producto')}</h4>
            <p>${escapeHTML(limit(p.descripcion, 420))}</p>
          </div>
          <button class="btn"
            data-add-to-cart
            data-id="${escapeAttr(p.id)}"
            data-nombre="${escapeAttr(p.nombre || 'Producto')}"
            data-precio="${Number(p.precio || 0)}"
            data-imagen="${escapeAttr(img)}">Agregar al carrito</button>
        </div>
      </div>
    </article>
  `;
}

// --------- Interacción flip (hover en desktop, tap en móvil) ---------
function enableCardFlip(root = document) {
  // Tap: alterna .flipped en móviles
  root.addEventListener(
    'click',
    (e) => {
      const card = e.target.closest('.card.flip');
      if (!card) return;
      // No voltear si fue clic en botón
      if (e.target.closest('button')) return;
      card.classList.toggle('flipped');
    },
    { passive: true }
  );
}

// --------- Helpers ---------
const ESC_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function limit(s = '', n = 420) {
  s = String(s);
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function escapeHTML(s = '') {
  return String(s).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}

function escapeAttr(s = '') {
  // Seguro para atributos entre comillas dobles
  return String(s).replace(/[&<"]/g, (ch) => ESC_MAP[ch]);
}
