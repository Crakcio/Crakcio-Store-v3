export function formatPEN(n){
  try{ return new Intl.NumberFormat('es-PE',{ style:'currency', currency:'PEN', maximumFractionDigits:0 }).format(n); }
  catch{ return `S/ ${Number(n||0).toFixed(0)}`; }
}
