import { publicImageUrl } from '../supabaseClient.js';

export function mapProductRecord(r){
  return {
    id: r.id,
    nombre: r.nombre,
    precio: r.precio,
    imagen_url: r.imagen_url,      // o publicImageUrl(r.imagen_url) si lo usas
    descripcion: r.descripcion,
    stock: r.stock,                // 👈 mantener
    activo: r.activo,              // 👈 mantener
    destacado: r.destacado,
    created_at: r.created_at
  };
}
