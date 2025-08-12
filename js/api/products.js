import { supabase } from '../supabaseClient.js';
import { mapProductRecord } from '../utils/map.js';

export async function fetchFeatured({ limit = 8 } = {}){
  const { data, error } = await supabase
    .from('productos')
    .select('id, nombre, precio, imagen_url, descripcion, destacado, created_at, stock, activo')
    .eq('destacado', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) { console.warn('fetchFeatured fallback mock:', error.message); return mockProducts(limit); }
  return (data || []).map(mapProductRecord);
}

export async function fetchRecent({ limit = 8 } = {}){
  const { data, error } = await supabase
    .from('productos')
    .select('id, nombre, precio, imagen_url, descripcion, destacado, created_at, stock, activo')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) { console.warn('fetchRecent fallback mock:', error.message); return mockProducts(limit, 1000); }
  return (data || []).map(mapProductRecord);
}

function mockProducts(n = 8, seedOffset = 0){
  const base = ['gamepad','headset','keyboard','mouse'];
  const descs = [
    'Gamepad inalámbrico con batería de larga duración.',
    'Audífonos con sonido envolvente 7.1, micrófono desmontable.',
    'Teclado mecánico RGB, switches blue, placa de aluminio.',
    'Mouse óptico 12.000 DPI, 6 botones programables.'
  ];
  return Array.from({length:n}).map((_,i)=>({
    id: 'mock-' + (seedOffset + i + 1),
    nombre: ['Gamepad Pro','Pulse 360','Crystal Keys','Speed Viper'][i%4],
    precio: [299,189,459,159][i%4],
    imagen_url: `images/products/${base[i%4]}.png`,
    descripcion: descs[i%4],
    stock: 7,          // 👈 importante
    activo: true       // 👈 importante
  }));
}


