import { applySavedTheme, toggleTheme } from './core/theme.js';
import { supabase } from './supabaseClient.js';
import { initCart, handleAddToCartClicks } from './cart/cart.js';
import { mountCartPanel, openCart } from './cart/panel.js';
import { initProfileMenu } from './core/profileMenu.js';

applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('year').textContent = new Date().getFullYear();

initCart();
mountCartPanel();
handleAddToCartClicks(document);
document.getElementById('btnCarrito')?.addEventListener('click', openCart);
await initProfileMenu();

// ------ Auth guard ------
const { data: { user } } = await supabase.auth.getUser();
if(!user){ window.location.href = 'auth/login.html'; }

// ------ Estado y refs ------
const PAGE_SIZE = 8; let page = 1; let total = 0;
const $ = s=>document.querySelector(s);
const lista = $('#listaPedidos');
const meta = $('#pedidosMeta');
const prev = $('#prev');
const next = $('#next');
const pageInfo = $('#pageInfo');
const fEstado = $('#fEstado');

await loadAndRender();

prev.addEventListener('click', ()=>{ if(page>1){ page--; loadAndRender(); }});
next.addEventListener('click', ()=>{ const pages=Math.max(1,Math.ceil(total/PAGE_SIZE)); if(page<pages){ page++; loadAndRender(); }});
fEstado.addEventListener('change', ()=>{ page=1; loadAndRender(); });

async function loadAndRender(){
  const { items, count } = await queryPedidos({ estado: fEstado.value, page, pageSize: PAGE_SIZE });
  total = count;
  lista.innerHTML = items.map(pedidoCard).join('') || `<div class="empty">No tienes pedidos aún.</div>`;
  meta.textContent = `${count} pedido${count===1?'':'s'}`;
  const pages = Math.max(1, Math.ceil(count/PAGE_SIZE));
  pageInfo.textContent = `Página ${page} / ${pages}`;
  prev.disabled = page<=1; next.disabled = page>=pages;

  // toggle de detalle
  lista.querySelectorAll('[data-toggle]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = btn.dataset.toggle;
      const row = lista.querySelector(`[data-row="${id}"]`);
      row?.classList.toggle('open');
    });
  });
}

async function queryPedidos({ estado, page, pageSize }){
  let q = supabase
    .from('pedidos')
    .select('id, created_at, estado, total, metodo_pago, detalle_pedido ( id, nombre, qty, precio, imagen_url )', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if(estado){ q = q.eq('estado', estado); }

  const from=(page-1)*pageSize, to=from+pageSize-1;
  q = q.range(from,to);

  const { data, error, count } = await q;
  if(error){ console.error(error); return { items:[], count:0 }; }
  return { items: data||[], count: count||0 };
}

function pedidoCard(p){
  const fecha = new Date(p.created_at).toLocaleString('es-PE');
  const total = (Number(p.total||0)).toFixed(2);
  const estadoBadge = `<span class="pill">${escapeHtml(p.estado||'pendiente')}</span>`;
  const detalles = (p.detalle_pedido||[]).map(d=>detalleItem(d)).join('') || '<div class="muted">(sin ítems)</div>';
  return `
  <article class="order" data-row="${p.id}">
    <header class="order-head">
      <div class="row gap"><strong>#${p.id}</strong><span>${fecha}</span>${estadoBadge}</div>
      <div class="row gap"><span>Método: <b>${escapeHtml(p.metodo_pago||'-')}</b></span><span>Total: <b>S/ ${total}</b></span>
      <button class="btn btn-ghost" data-toggle="${p.id}">Ver detalle</button></div>
    </header>
    <div class="order-body">${detalles}</div>
  </article>`;
}

function detalleItem(d){
  const img = d.imagen_url ? d.imagen_url : '';
  const precio = Number(d.precio||0).toFixed(2);
  return `<div class="order-item">
    ${img ? `<img src="${img}" alt="${escapeAttr(d.nombre||'Producto')}" loading="lazy"/>` : ''}
    <div class="col">
      <div class="name">${escapeHtml(d.nombre||'Producto')}</div>
      <div class="muted">Cantidad: ${d.qty||1}</div>
    </div>
    <div class="col end">S/ ${precio}</div>
  </div>`;
}

function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }
function escapeAttr(s=''){ return String(s).replace(/[&<"]/g, c=>({"&":"&amp;","<":"&lt;","\"":"&quot;"}[c])); }

/* ============ CSS extra (puedes mover a style-*.css) ============ */
const style = document.createElement('style');
style.textContent = `
.orders{display:flex;flex-direction:column;gap:10px}
.order{border:1px solid var(--border);border-radius:14px;overflow:hidden}
.order-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:linear-gradient(180deg, rgba(255,255,255,.04), rgba(255,255,255,.02));}
.order-body{display:none;padding:10px 12px}
.order.open .order-body{display:block}
.order-item{display:grid;grid-template-columns:56px 1fr auto;gap:10px;align-items:center;border-top:1px solid var(--border);padding:10px 0}
.order-item img{width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--border)}
.order-item .name{font-weight:600}
.order-item .muted{color:var(--txt-2);font-size:12px}
.col.end{text-align:right}
.empty{color:var(--txt-2);text-align:center;padding:20px}
`;
document.head.appendChild(style);