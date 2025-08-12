import { supabase, publicImageUrl } from './supabaseClient.js';
import { formatPEN } from './utils/format.js';
import { applySavedTheme, toggleTheme } from './core/theme.js';

// ---------- Bootstrap ----------
applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', ()=>{ toggleTheme(); toast(`Tema: ${localStorage.getItem('crakcio-theme')?.toUpperCase()||'A'}`, 'info'); });

// Toast util
const toastHost = document.getElementById('toasts');
function toast(message, type='info', ms=2200){
  if(!toastHost) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${escapeHtml(message)}</span>`;
  toastHost.appendChild(el);
  setTimeout(()=>{ el.style.animation = 'toast-out .18s ease-in forwards'; setTimeout(()=>el.remove(), 220); }, ms);
}

document.querySelectorAll('.admin-tabs .tab').forEach(btn=>{
  btn.addEventListener('click',()=>switchTab(btn.dataset.tab));
});


// Autenticación + check admin
const adminUserEl = document.getElementById('adminUser');
const { data: { user } } = await supabase.auth.getUser();
if(!user){ window.location.href = 'auth/login.html'; }

const { data: perfil } = await supabase
  .from('usuarios')
  .select('nombre, rol')
  .eq('user_id', user.id)
  .maybeSingle();

if(!perfil || perfil.rol !== 'admin'){
  alert('Acceso restringido: se requiere rol admin.');
  window.location.href = 'index.html';
}
adminUserEl.textContent = `Admin: ${perfil?.nombre || 'Usuario'}`;

document.getElementById('btnLogout')?.addEventListener('click', async()=>{
  await supabase.auth.signOut();
  window.location.href = 'index.html';
});

// ---------- Productos ----------
const tablaProductosBody = document.querySelector('#tablaProductos tbody');
const prodSearch = document.getElementById('prodSearch');
const prodCategoria = document.getElementById('prodCategoria');
const btnRefrescarProductos = document.getElementById('btnRefrescarProductos');

let productos = [];
await cargarProductos();
renderProductos();

btnRefrescarProductos.addEventListener('click', async()=>{ await cargarProductos(); renderProductos(); toast('Producto eliminado', 'info'); });
prodSearch.addEventListener('input', renderProductos);
prodCategoria.addEventListener('change', renderProductos);

// Rellena opciones de categoría detectadas
function syncCategorias(){
  const cats = Array.from(new Set(productos.map(p=>p.categoria).filter(Boolean))).sort();
  prodCategoria.innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c=>`<option>${escapeHtml(c)}</option>`).join('');
}

async function cargarProductos(){
  const { data, error } = await supabase
    .from('productos')
    .select('*')
    .order('created_at', { ascending: false });
  if(error){ console.error(error); toast('Error cargando productos', 'error'); return; }
  productos = data.map(p=>({
    ...p,
    imagen_url: p.imagen_url ? publicImageUrl(p.imagen_url) : ''
  }));
  syncCategorias();
}

function renderProductos(){
  const q = (prodSearch.value||'').toLowerCase();
  const cat = prodCategoria.value||'';
  const rows = productos.filter(p=>
    (!q || (p.nombre||'').toLowerCase().includes(q)) &&
    (!cat || (p.categoria||'')===cat)
  ).map(rowProductoHTML).join('');
  tablaProductosBody.innerHTML = rows || `<tr><td colspan="8" style="text-align:center;color:var(--txt-2)">Sin resultados</td></tr>`;

  tablaProductosBody.querySelectorAll('[data-edit]').forEach(btn=>btn.addEventListener('click',()=>loadForm(btn.dataset.edit)));
  tablaProductosBody.querySelectorAll('[data-del]').forEach(btn=>btn.addEventListener('click',()=>deleteProducto(btn.dataset.del)));
}

function rowProductoHTML(p){
  return `<tr>
    <td>${p.id}</td>
    <td>${p.imagen_url ? `<img src="${p.imagen_url}" alt="${escapeHtml(p.nombre)}"/>` : ''}</td>
    <td>${escapeHtml(p.nombre||'')}</td>
    <td>${formatPEN(p.precio||0)}</td>
    <td>${escapeHtml(p.categoria||'')}</td>
    <td>${p.stock??0}</td>
    <td>${p.destacado? '✔️' : ''}</td>
    <td>
      <button class="btn btn-ghost" data-edit="${p.id}">Editar</button>
      <button class="btn btn-ghost" data-del="${p.id}">Eliminar</button>
    </td>
  </tr>`;
}

// Form producto (crear/editar)
const f = document.getElementById('formProducto');
const btnResetProducto = document.getElementById('btnResetProducto');
const btnGuardarProducto = document.getElementById('btnGuardarProducto');
btnResetProducto.addEventListener('click', ()=> f.reset());

f.addEventListener('submit', async(e)=>{
  e.preventDefault(); btnGuardarProducto.disabled = true;
  try{
    const fd = new FormData(f);
    const id = fd.get('id');
    const nombre = (fd.get('nombre')||'').toString().trim();
    const precio = Number(fd.get('precio')||0);
    const categoria = (fd.get('categoria')||'').toString().trim();
    const stock = Number(fd.get('stock')||0);
    const destacado = !!fd.get('destacado');

    // Manejo de imagen: si hay archivo, subimos; si no, usamos lo que viene en imagen_url como ruta/URL.
    let imagen_url = (fd.get('imagen_url')||'').toString().trim();
    const file = fd.get('imagen_file');
    if(file && file.size){
      const path = await uploadProductImage(file);
      imagen_url = path; // guardamos la RUTA del bucket; UI convertirá a URL pública
    }

    const payload = { nombre, precio, categoria, stock, destacado, imagen_url };

    if(id){
      const { error } = await supabase.from('productos').update(payload).eq('id', id);
      if(error) throw error; toast('Producto actualizado', 'success');
    }else{
      const { error } = await supabase.from('productos').insert([payload]);
      if(error) throw error; toast('Producto creado', 'success');
    }

    await cargarProductos(); renderProductos(); toast('Producto eliminado', 'info'); f.reset();
  }catch(err){ console.error(err); toast('Error al guardar', 'error'); }
  finally{ btnGuardarProducto.disabled = false; }
});

async function uploadProductImage(file){
  const folder = 'uploads';
  const ext = (file.name.split('.').pop()||'png').toLowerCase();
  const safeName = file.name.replace(/[^a-z0-9\.\-_]/gi,'_').toLowerCase();
  const path = `${folder}/${Date.now()}_${safeName}`;
  const { error } = await supabase.storage.from('imgproductos').upload(path, file, { upsert: false, contentType: file.type || `image/${ext}` });
  if(error) throw error;
  toast('Imagen subida', 'success');
  return path; // guardamos la RUTA (no la URL)
}

function loadForm(id){
  const p = productos.find(x=>String(x.id)===String(id));
  if(!p) return;
  f.id.value = p.id;
  f.nombre.value = p.nombre||'';
  f.precio.value = p.precio||0;
  f.categoria.value = p.categoria||'';
  f.stock.value = p.stock??0;
  f.destacado.checked = !!p.destacado;
  f.imagen_url.value = p.imagen_url||'';
  f.imagen_file.value = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteProducto(id){
  if(!confirm('¿Eliminar producto #' + id + '?')) return;
  const { error } = await supabase.from('productos').delete().eq('id', id);
  if(error){ toast('No se pudo eliminar', 'error'); return; }
  await cargarProductos(); renderProductos(); toast('Producto eliminado', 'info');
}

// ---------- Pedidos ----------
const tablaPedidosBody = document.querySelector('#tablaPedidos tbody');
const tablaDetalleBody = document.querySelector('#tablaDetalle tbody');
const detalleTitulo = document.getElementById('detalleTitulo');
const pedEstadoFiltro = document.getElementById('pedEstadoFiltro');
const btnRefrescarPedidos = document.getElementById('btnRefrescarPedidos');

let pedidos = [];
await cargarPedidos();
renderPedidos();

pedEstadoFiltro.addEventListener('change', renderPedidos);
btnRefrescarPedidos.addEventListener('click', async()=>{ await cargarPedidos(); renderPedidos(); });

async function cargarPedidos(){
  const estado = pedEstadoFiltro.value || undefined;
  let q = supabase.from('pedidos').select('*').order('created_at', { ascending:false }).limit(200);
  if(estado) q = q.eq('estado', estado);
  const { data, error } = await q;
  if(error){ console.error(error); toast('Error cargando productos', 'error'); return; }
  pedidos = data;
}

function renderPedidos(){
  tablaPedidosBody.innerHTML = pedidos.map(p=>rowPedidoHTML(p)).join('') || `<tr><td colspan="8" style="text-align:center;color:var(--txt-2)">Sin pedidos</td></tr>`;
  tablaPedidosBody.querySelectorAll('[data-ver]').forEach(btn=>btn.addEventListener('click',()=>verDetalle(btn.dataset.ver)));
  tablaPedidosBody.querySelectorAll('select[data-estado]').forEach(sel=>sel.addEventListener('change',()=>cambiarEstado(sel.dataset.id, sel.value)));
}

function rowPedidoHTML(p){
  const fecha = new Date(p.created_at).toLocaleString('es-PE');
  return `<tr>
    <td>${p.id}</td>
    <td>${fecha}</td>
    <td>${escapeHtml(p.nombre_cliente||'')}</td>
    <td>${escapeHtml(p.telefono_cliente||'')}</td>
    <td>${formatPEN(p.total||0)}</td>
    <td>${escapeHtml(p.metodo_pago||'')}</td>
    <td>
      <select data-estado data-id="${p.id}">
        ${['pendiente','pagado','enviado','entregado','cancelado'].map(s=>`<option ${p.estado===s?'selected':''}>${s}</option>`).join('')}
      </select>
    </td>
    <td>
      <button class="btn btn-ghost" data-ver="${p.id}">Ver detalle</button>
    </td>
  </tr>`;
}

async function cambiarEstado(id, estado){
  const { error } = await supabase.from('pedidos').update({ estado }).eq('id', id);
  if(error){ toast('No se pudo actualizar el estado', 'error'); return; }
  const p = pedidos.find(x=>x.id===Number(id)); if(p) p.estado = estado; toast('Estado actualizado', 'success');
}

async function verDetalle(id){
  const { data, error } = await supabase
    .from('detalle_pedido')
    .select('nombre, precio, qty')
    .eq('pedido_id', id)
    .order('id');
  if(error){ console.error(error); toast('Error cargando productos', 'error'); return; }
  detalleTitulo.textContent = `#${id}`;
  tablaDetalleBody.innerHTML = (data||[]).map(d=>`
    <tr>
      <td>${escapeHtml(d.nombre)}</td>
      <td>${formatPEN(d.precio)}</td>
      <td>${d.qty}</td>
      <td>${formatPEN(d.precio*d.qty)}</td>
    </tr>
  `).join('');
}

// ---------- Stats (simple SVG) ----------
switchTab('productos'); // default

const stats = await computeStats();
renderBarChart('#chartPedidosDia', stats.pedidosPorDia.map(d=>({ label: d.dia.slice(5), value: d.count })));
renderBarChart('#chartTopProductos', stats.topProductos.map(d=>({ label: d.nombre.slice(0,10), value: d.total_qty })));

async function computeStats(){
  // pedidos por día (últimos 14)
  const desde = new Date(Date.now()-14*24*60*60*1000).toISOString();
  const { data: ped, error: e1 } = await supabase
    .from('pedidos')
    .select('id, created_at')
    .gte('created_at', desde);
  if(e1){ console.warn(e1); }
  const map = new Map();
  for(const p of (ped||[])){
    const dia = p.created_at.slice(0,10);
    map.set(dia, (map.get(dia)||0)+1);
  }
  const pedidosPorDia = Array.from(map.entries()).sort((a,b)=>a[0].localeCompare(b[0])).map(([dia,count])=>({ dia, count }));

  // top productos vendidos (agrupado por nombre)
  const { data: det, error: e2 } = await supabase
    .from('detalle_pedido')
    .select('nombre, qty');
  if(e2){ console.warn(e2); }
  const agg = new Map();
  for(const d of (det||[])){
    const k = d.nombre||'Producto';
    agg.set(k, (agg.get(k)||0) + (d.qty||0));
  }
  const topProductos = Array.from(agg.entries()).map(([nombre,total_qty])=>({ nombre, total_qty })).sort((a,b)=>b.total_qty-a.total_qty).slice(0,10);

  return { pedidosPorDia, topProductos };
}

function renderBarChart(sel, data){
  const el = document.querySelector(sel); if(!el){ return; }
  const W = el.clientWidth || 300, H = el.clientHeight || 260;
  const pad = 28; const max = Math.max(1, ...data.map(d=>d.value));
  const bw = (W - pad*2) / data.length;
  const bars = data.map((d,i)=>{
    const h = Math.round((H - pad*2) * d.value / max);
    const x = Math.round(pad + i*bw);
    const y = Math.round(H - pad - h);
    return `<rect x="${x}" y="${y}" width="${Math.max(8,bw-6)}" height="${h}" rx="6" fill="currentColor" opacity="0.9"></rect>
            <text x="${x+Math.max(8,bw-6)/2}" y="${H-8}" font-size="10" text-anchor="middle" fill="var(--txt-2)">${escapeHtml(d.label)}</text>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="color: var(--brand-1)">${bars}</svg>`;
}

async function switchTab(tab){
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active', p.id===`tab-${tab}`));
  if(tab==='reclamos'){
    // listeners una sola vez
    if(!window.__reclamosInit){
      window.__reclamosInit = true;
      document.getElementById('btnRefrescarReclamos')?.addEventListener('click', async()=>{ await cargarReclamos(); renderReclamos(); });
      document.getElementById('recEstadoFiltro')?.addEventListener('change', async()=>{ await cargarReclamos(); renderReclamos(); });
    }
    await cargarReclamos();
    renderReclamos();
  }
}

// ---- Reclamos (Admin) ----
let reclamos = [];

async function cargarReclamos(){
  const recEstadoFiltro = document.getElementById('recEstadoFiltro');
  let q = supabase.from('reclamos').select('*').order('created_at', { ascending:false }).limit(500);
  if(recEstadoFiltro?.value){ q = q.eq('estado', recEstadoFiltro.value); }
  const { data, error } = await q;
  if(error){ console.error(error); toast?.('Error cargando reclamos','error'); return; }
  reclamos = data || [];
}

function renderReclamos(){
  const tablaReclamosBody = document.querySelector('#tablaReclamos tbody');
  const reclamoDetalle = document.getElementById('reclamoDetalle');
  if(!tablaReclamosBody) return;

  tablaReclamosBody.innerHTML = (reclamos||[]).map(r=>`
    <tr>
      <td>${r.id}</td>
      <td>${new Date(r.created_at).toLocaleString('es-PE')}</td>
      <td>${escapeHtml(r.nombre||'')}</td>
      <td>${escapeHtml(r.email||'')}</td>
      <td>${escapeHtml(r.telefono||'')}</td>
      <td>${escapeHtml(r.tipo||'')}</td>
      <td>
        <select data-rec-estado data-id="${r.id}">
          ${['recibido','en_proceso','resuelto','rechazado'].map(s=>`<option ${r.estado===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </td>
      <td><button class="btn btn-ghost" data-rec-ver="${r.id}">Ver</button></td>
    </tr>
  `).join('') || `<tr><td colspan="8" style="text-align:center;color:var(--txt-2)">Sin registros</td></tr>`;

  tablaReclamosBody.querySelectorAll('[data-rec-ver]')
    .forEach(b=>b.addEventListener('click',()=>{
      const id = b.dataset.recVer; const r = reclamos.find(x=>String(x.id)===String(id));
      if(!r) return; reclamoDetalle.textContent = `#${r.id} — ${r.tipo}\n\n${r.detalle}`;
    }));

  tablaReclamosBody.querySelectorAll('select[data-rec-estado]')
    .forEach(s=>s.addEventListener('change',async()=>{
      const id = s.dataset.id; const estado = s.value;
      const { error } = await supabase.from('reclamos').update({ estado }).eq('id', id);
      if(error){ toast?.('No se pudo actualizar','error'); return; }
      const r = reclamos.find(x=>String(x.id)===String(id)); if(r) r.estado = estado;
      toast?.('Estado actualizado','success');
    }));
}

function escapeHtml(s=''){ return s.toString().replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }

