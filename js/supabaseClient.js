import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://twznikjjvtoedfaxbuvf.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR3em5pa2pqdnRvZWRmYXhidXZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyOTI1NDAsImV4cCI6MjA2ODg2ODU0MH0.aOQ10hq-syYqrenvFxveBQj6wKqdDtsDKfykSm42MFE';
export const IMG_BUCKET = 'imgproductos';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Construye URL pública de una imagen del bucket si viene sólo la ruta
export function publicImageUrl(path){
  if(!path) return '';
  // Si ya es una URL completa, la regresamos tal cual
  if(/^https?:\/\//i.test(path)) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${IMG_BUCKET}/${path.replace(/^\//,'')}`;
}