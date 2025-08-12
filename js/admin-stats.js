// js/admin-stats.js
import { supabase } from "./supabaseClient.js";

// ====== Utils de fechas ======
function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}
function toISO(x) { return x.toISOString(); }
function fmtMoney(n) { return `S/ ${Number(n || 0).toFixed(2)}`; }
function fmtDM(d) { return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth()+1).padStart(2, "0")}`; }

// ====== DOM refs ======
const root = document.getElementById("stats-area");
const kpiHost = document.getElementById("kpi-cards");
const barsHost = document.getElementById("chart-pedidos-14d");
const topList = document.getElementById("top-prod-30d");

if (root) injectStyles();

function injectStyles() {
  if (document.getElementById("admin-stats-styles")) return;
  const css = document.createElement("style");
  css.id = "admin-stats-styles";
  css.textContent = `
    #stats-area { display: grid; gap: 16px; }
    .kpi-grid { display: grid; gap: 12px; grid-template-columns: repeat(4, minmax(0,1fr)); }
    .kpi { background: #0c1329; border: 1px solid #1a2447; border-radius: 16px; padding: 14px; box-shadow: 0 8px 24px rgba(0,0,0,.25); }
    .kpi h4 { margin: 0 0 6px; font-size: 12px; color: #8ea3ff; letter-spacing: .3px; text-transform: uppercase; }
    .kpi .val { font-size: 22px; font-weight: 700; color: #e9edff; }
    .card { background: #0b1020; border: 1px solid #1a2447; border-radius: 16px; padding: 16px; }
    .card h3 { margin: 0 0 12px; color: #bcd1ff; font-weight: 600; }
    .bars { display: grid; grid-auto-flow: column; align-items: end; gap: 8px; height: 160px; padding: 8px 0; }
    .bar { background: linear-gradient(180deg, #6ea8ff, #3b7bff); border-radius: 6px 6px 0 0; position: relative; }
    .bar .lbl { position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); font-size: 11px; color: #99a7c2; }
    .bar .val { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 11px; color: #cfe1ff; }
    .top-list { margin: 0; padding-left: 18px; }
    .top-list li { margin-bottom: 8px; color: #dbe5ff; }
    @media (max-width: 920px){ .kpi-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
  `;
  document.head.appendChild(css);
}

// ====== Cargas desde Supabase ======
async function getPedidosHoy() {
  const from = toISO(startOfDay());
  const to = toISO(endOfDay());
  const { data, error } = await supabase
    .from("pedidos")
    .select("id,total,created_at,estado")
    .gte("created_at", from)
    .lte("created_at", to);
  if (error) throw error;
  return data || [];
}

async function getPedidosUltimosDias(dias = 30) {
  const from = toISO(daysAgo(dias - 1));
  const to = toISO(endOfDay());
  const { data, error } = await supabase
    .from("pedidos")
    .select("id,total,created_at,estado")
    .gte("created_at", from)
    .lte("created_at", to)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

async function getTopProductos30d() {
  // 1) Traer pedidos de 30d para obtener sus IDs
  const pedidos = await getPedidosUltimosDias(30);
  const ids = pedidos.map(p => p.id);
  if (!ids.length) return [];
  // 2) Traer detalles por esos pedidos
  const { data, error } = await supabase
    .from("detalle_pedido")
    .select("producto_id,nombre,qty,precio,pedido_id")
    .in("pedido_id", ids);
  if (error) throw error;
  const map = new Map();
  for (const d of data || []) {
    const key = d.producto_id || d.nombre; // fallback por si no hay id
    const prev = map.get(key) || { id: d.producto_id, nombre: d.nombre, qty: 0, total: 0 };
    prev.qty += Number(d.qty || 0);
    prev.total += Number(d.precio || 0) * Number(d.qty || 0);
    map.set(key, prev);
  }
  return [...map.values()].sort((a,b) => b.qty - a.qty).slice(0, 5);
}

// ====== Render ======
function renderKPIs({ hoy, ult30 }) {
  const pedidosHoy = hoy.length;
  const ingresos30 = ult30.reduce((acc,p) => acc + Number(p.total || 0), 0);
  const pedidos30 = ult30.length;
  const ticketProm = pedidos30 ? ingresos30 / pedidos30 : 0;

  kpiHost.innerHTML = `
    ${kpi("Pedidos hoy", pedidosHoy)}
    ${kpi("Ingresos 30d", fmtMoney(ingresos30))}
    ${kpi("Pedidos 30d", pedidos30)}
    ${kpi("Ticket promedio", fmtMoney(ticketProm))}
  `;
}
function kpi(label, val){
  return `<div class="kpi"><h4>${label}</h4><div class="val">${val}</div></div>`;
}

function renderPedidos14d(ult30) {
  // construir serie de últimos 14 días
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = daysAgo(i);
    days.push({ key: d.toISOString().slice(0,10), label: fmtDM(d), count: 0 });
  }
  for (const p of ult30) {
    const key = new Date(p.created_at).toISOString().slice(0,10);
    const bucket = days.find(x => x.key === key);
    if (bucket) bucket.count++;
  }
  const max = Math.max(1, ...days.map(d => d.count));
  barsHost.innerHTML = days.map(d => {
    const h = Math.round((d.count / max) * 100);
    return `<div class="bar" style="height:${h}%"><span class="val">${d.count||""}</span><span class="lbl">${d.label}</span></div>`;
  }).join("");
}

function renderTopList(items) {
  if (!items.length) { topList.innerHTML = `<li>No hay datos</li>`; return; }
  topList.innerHTML = items.map((x,i) =>
    `<li><strong>${i+1}.</strong> ${escapeHtml(x.nombre || "Producto")}
     — ${x.qty} uds · ${fmtMoney(x.total)}</li>`
  ).join("");
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
}

// ====== Orquestación ======
async function loadStats() {
  if (!root) return;
  try {
    // Cargas en paralelo donde se pueda
    const [hoy, ult30, top] = await Promise.all([
      getPedidosHoy(),
      getPedidosUltimosDias(30),
      getTopProductos30d(),
    ]);
    renderKPIs({ hoy, ult30 });
    renderPedidos14d(ult30);
    renderTopList(top);
  } catch (e) {
    console.error("Admin stats error:", e);
    root.insertAdjacentHTML("beforeend", `<div class="card">No se pudieron cargar las estadísticas.</div>`);
  }
}

// Espera al DOM listo para no pelear con admin.js
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadStats);
} else {
  loadStats();
}