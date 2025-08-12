import { supabase } from "./supabaseClient.js";

async function ensureAuth() {
  // 1) Revisa si hay usuario activo
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirectToLogin();
    return;
  }

  // 2) Expone un evento global para que otras partes sepan que hay sesión
  window.dispatchEvent(new CustomEvent("auth:ready", { detail: { user } }));

  // 3) Si el usuario cierra sesión, redirige al login
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") redirectToLogin();
  });
}

function redirectToLogin(){
  const next = encodeURIComponent(location.pathname + location.search + location.hash);
  location.replace(`/login.html?next=${next}`);
}

// Auto-ejecuta al importar
ensureAuth();

export {};