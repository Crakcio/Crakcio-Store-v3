let toastContainer;

function ensureContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.style.position = 'fixed';
    toastContainer.style.top = '1rem';
    toastContainer.style.right = '1rem';
    toastContainer.style.zIndex = '9999';
    toastContainer.style.display = 'flex';
    toastContainer.style.flexDirection = 'column';
    toastContainer.style.gap = '0.5rem';
    document.body.appendChild(toastContainer);
  }
}

export function toast(message, { type = 'info', duration = 3000 } = {}) {
  ensureContainer();

  const toastEl = document.createElement('div');
  toastEl.className = `toast toast-${type}`;
  toastEl.textContent = message;

  // Estilo base
  toastEl.style.padding = '0.75rem 1rem';
  toastEl.style.borderRadius = '8px';
  toastEl.style.color = '#fff';
  toastEl.style.fontFamily = 'system-ui, sans-serif';
  toastEl.style.fontSize = '0.95rem';
  toastEl.style.boxShadow = '0 0 10px rgba(0,0,0,0.5)';
  toastEl.style.opacity = '0';
  toastEl.style.transform = 'translateX(100%)';
  toastEl.style.transition = 'all 0.4s ease';

  // Colores según tipo
  const colors = {
    success: 'linear-gradient(90deg, #00ff88, #00cc66)',
    error: 'linear-gradient(90deg, #ff0044, #cc0033)',
    info: 'linear-gradient(90deg, #00cfff, #0088cc)',
    warning: 'linear-gradient(90deg, #ffbb00, #cc9900)'
  };
  toastEl.style.background = colors[type] || colors.info;
  toastEl.style.textShadow = '0 0 5px rgba(0,0,0,0.5)';

  // Insertar y animar
  toastContainer.appendChild(toastEl);
  requestAnimationFrame(() => {
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translateX(0)';
  });

  // Cierre automático
  const timeout = setTimeout(() => closeToast(), duration);

  // Cierre manual
  toastEl.addEventListener('click', () => closeToast());

  function closeToast() {
    toastEl.style.opacity = '0';
    toastEl.style.transform = 'translateX(100%)';
    clearTimeout(timeout);
    setTimeout(() => toastEl.remove(), 400);
  }
}

// ===============================
// Uso:
// import { toast } from './ui/toast.js';
// toast('Producto agregado al carrito', { type: 'success' });
// toast('Error en el pago', { type: 'error', duration: 5000 });
// ===============================


// ===============================
// /ui/toast.js — Módulo de notificaciones (estilo gamer/neón)
// ===============================
const DEFAULTS = {
  type: "info",            // 'success' | 'error' | 'warning' | 'info'
  duration: 3000,           // ms; 0 = no autodestruir
  dismissible: true,        // mostrar botón cerrar
  position: "bottom-right",// 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
  ariaLive: "polite",       // 'polite' | 'assertive'
};

let container = null;
let currentPosition = DEFAULTS.position;

function ensureContainer(position = DEFAULTS.position){
  if (container && currentPosition === position) return container;
  currentPosition = position;
  if (container) container.remove();
  container = document.createElement("div");
  container.className = `toast-container pos-${position}`;
  container.setAttribute("role", "region");
  container.setAttribute("aria-label", "Notificaciones");
  document.body.appendChild(container);
  return container;
}

function iconFor(type){
  switch(type){
    case 'success': return '✔️';
    case 'error': return '⛔';
    case 'warning': return '⚠️';
    default: return '🔔';
  }
}

export function toast(message, opts = {}){
  const o = { ...DEFAULTS, ...opts };
  const host = ensureContainer(o.position);

  const el = document.createElement('div');
  el.className = `toast toast-${o.type}`;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', o.ariaLive);
  el.innerHTML = `
    <div class="toast-icon">${iconFor(o.type)}</div>
    <div class="toast-body">${escapeHtml(message)}</div>
    ${o.dismissible ? '<button class="toast-close" aria-label="Cerrar">×</button>' : ''}
  `;

  // Cerrar manual
  if (o.dismissible){
    el.querySelector('.toast-close').addEventListener('click', () => dismiss(el));
  }

  // Auto-destruir
  let timer = null;
  if (o.duration > 0){
    timer = setTimeout(() => dismiss(el), o.duration);
  }

  // Entrar animado
  requestAnimationFrame(() => {
    host.appendChild(el);
    // forzar reflow para animación
    void el.offsetWidth;
    el.classList.add('show');
  });

  return {
    dismiss: () => dismiss(el),
    update: (msg, nextOpts={}) => {
      if (msg != null) el.querySelector('.toast-body').textContent = msg;
      if (nextOpts.type){ el.classList.remove('toast-success','toast-error','toast-warning','toast-info'); el.classList.add(`toast-${nextOpts.type}`); }
    }
  };
}

export function toastSuccess(msg, opts){ return toast(msg, { ...opts, type:'success' }); }
export function toastError(msg, opts){ return toast(msg, { ...opts, type:'error' }); }
export function toastWarning(msg, opts){ return toast(msg, { ...opts, type:'warning' }); }
export function toastInfo(msg, opts){ return toast(msg, { ...opts, type:'info' }); }

function dismiss(el){
  if (!el) return;
  el.classList.remove('show');
  el.classList.add('hide');
  el.addEventListener('animationend', () => el.remove(), { once:true });
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
}