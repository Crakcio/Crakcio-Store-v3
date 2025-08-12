// FILE: js/categorias/base.js
import { applySavedTheme, toggleTheme } from '../core/theme.js';
import { supabase, publicImageUrl } from '../supabaseClient.js';
import { renderGrid } from '../ui/render.js';
import { mapProductRecord } from '../utils/map.js';
import { initCart, handleAddToCartClicks } from '../cart/cart.js';
import { mountCartPanel, openCart } from '../cart/panel.js';
import { initProfileMenu } from '../core/profileMenu.js';

export async function initCategoryPage({ category, pageSize = 12 }){
  // Boot UI
  applySavedTheme();
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
  document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());

  // Cart + perfil
  initCart();
  mountCartPanel();
  handleAddToCartClicks(document);
  document.getElementById('btnCarrito')?.addEventListener('click', openCart);
  await initProfileMenu();

  // Refs
  const $ = (s)=>document.querySelector(s);
  const q = $('#q'); const sort = $('#sort');
  const min = $('#min'); const max = $('#max');
  const apply = $('#apply');
  const prev = $('#prev'); const next = $('#next');
  const meta = $('#meta'); const pageInfo = $('#pageInfo');
  let page = 1, total = 0;

  // Events
  apply?.addEventListener('click',()=>{ page=1; loadAndRender(); });
  prev?.addEventListener('click',()=>{ if(page>1){ page--; loadAndRender(); } });
  next?.addEventListener('click',()=>{ const pages=Math.max(1,Math.ceil(total/pageSize)); if(page<pages){ page++; loadAndRender(); } });
  q?.addEventListener('keydown',(e)=>{ if(e.key==='Enter'){ page=1; loadAndRender(); } });

  await loadAndRender();

  async function loadAndRender(){
    const { items, count } = await queryProducts({
      categoria: category,
      q: (q?.value||'').trim(),
      sort: (sort?.value||'created_at.desc'),
      precioMin: Number(min?.value||0),
      precioMax: Number(max?.value||0),
      page, pageSize
    });
    total = count;
    renderGrid('#cat-grid', items.map(mapProductRecord));
    meta && (meta.textContent = `${count} resultado${count===1?'':'s'}`);
    const pages = Math.max(1, Math.ceil(count/pageSize));
    pageInfo && (pageInfo.textContent = `Página ${page} / ${pages}`);
    if(prev) prev.disabled = page<=1;
    if(next) next.disabled = page>=pages;
  }
}

async function queryProducts({ categoria, q, sort, precioMin, precioMax, page, pageSize }){
  let qy = supabase.from('productos').select('*', { count:'exact' }).eq('categoria', categoria);
  if(q){ qy = qy.ilike('nombre', `%${q}%`); }
  if(precioMin>0){ qy = qy.gte('precio', precioMin); }
  if(precioMax>0){ qy = qy.lte('precio', precioMax); }
  const [field, dir] = (sort||'created_at.desc').split('.');
  qy = qy.order(field, { ascending: dir==='asc' });
  const from=(page-1)*pageSize, to=from+pageSize-1; qy = qy.range(from,to);
  const { data, error, count } = await qy;
  if(error){ console.error(error); return { items:[], count:0 }; }
  const items = (data||[]).map(r=>({ ...r, imagen_url: r.imagen_url ? publicImageUrl(r.imagen_url) : '' }));
  return { items, count: count||0 };
}
