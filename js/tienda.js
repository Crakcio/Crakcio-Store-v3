import { applySavedTheme, toggleTheme } from './core/theme.js';
import { supabase, publicImageUrl } from './supabaseClient.js';
import { renderGrid } from './ui/render.js';
import { mapProductRecord } from './utils/map.js';
import { initCart, handleAddToCartClicks } from './cart/cart.js';
import { mountCartPanel, openCart } from './cart/panel.js';
import { initProfileMenu } from './core/profileMenu.js'

// ---------- UI refs ----------
const $ = s => document.querySelector(s);
const q = $('#q');
const cat = $('#cat');
const min = $('#min');
const max = $('#max');
const sort = $('#sort');
const apply = $('#apply');
const prev = $('#prev');
const next = $('#next');
const meta = $('#meta');
const pageInfo = $('#pageInfo');

// ---------- App state ----------
const PAGE_SIZE = 12;
let page = 1;   // 1-based
let total = 0;

// ---------- Boot ----------
applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

initCart();
mountCartPanel();
handleAddToCartClicks(document);

document.getElementById('btnCarrito')?.addEventListener('click', openCart);

await loadCategorias();
await loadAndRender();

// Interacciones
apply.addEventListener('click', ()=>{ page = 1; loadAndRender(); });
prev.addEventListener('click', ()=>{ if(page>1){ page--; loadAndRender(); }});
next.addEventListener('click', ()=>{ const pages = Math.max(1, Math.ceil(total/PAGE_SIZE)); if(page<pages){ page++; loadAndRender(); }});
q.addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ page=1; loadAndRender(); }});

// ---------- Data ----------
async function loadCategorias(){
  const { data, error } = await supabase
    .from('productos')
    .select('categoria')
    .not('categoria','is', null)
    .limit(1000);
  if(error){ console.warn('categorias', error); return; }
  const cats = Array.from(new Set((data||[]).map(r=>r.categoria).filter(Boolean))).sort();
  cat.innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c=>`<option>${escapeHtml(c)}</option>`).join('');
}

async function loadAndRender(){
  const { items, count } = await queryProducts({
    q: (q.value||'').trim(),
    categoria: cat.value||'',
    precioMin: Number(min.value||0),
    precioMax: Number(max.value||0),
    sort: sort.value,
    page,
    pageSize: PAGE_SIZE
  });
  total = count || 0;
  renderGrid('#tienda-grid', items.map(mapProductRecord));
  meta.textContent = `${count||0} resultado${(count||0)===1?'':'s'}`;
  const pages = Math.max(1, Math.ceil((count||0)/PAGE_SIZE));
  pageInfo.textContent = `Página ${page} / ${pages}`;
  prev.disabled = page<=1; next.disabled = page>=pages;
}

async function queryProducts({ q, categoria, precioMin, precioMax, sort, page, pageSize }){
  let qy = supabase
    .from('productos')
    .select('*', { count: 'exact' });

  if(q){ qy = qy.ilike('nombre', `%${q}%`); }
  if(categoria){ qy = qy.eq('categoria', categoria); }
  if(precioMin>0){ qy = qy.gte('precio', precioMin); }
  if(precioMax>0){ qy = qy.lte('precio', precioMax); }

  // sort: campo.direccion (e.g., precio.asc)
  const [field, dir] = (sort||'created_at.desc').split('.');
  qy = qy.order(field, { ascending: (dir==='asc') });

  const from = (page-1)*pageSize;
  const to = from + pageSize - 1;
  qy = qy.range(from, to);

  const { data, error, count } = await qy;
  if(error){ console.error('queryProducts', error); return { items: [], count: 0 }; }

  const items = (data||[]).map(r=>({ ...r, imagen_url: r.imagen_url ? publicImageUrl(r.imagen_url) : '' }));
  return { items, count: count||0 };
}

function escapeHtml(s=''){ return s.replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }
