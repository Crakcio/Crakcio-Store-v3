import { supabase } from "../supabaseClient.js";

async function getUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user || null;
}

async function getRoleFromDB(uid) {
  const { data, error } = await supabase.from("usuarios")
    .select("rol").eq("id", uid).single();
  if (error) { console.warn("usuarios select error:", error); return null; }
  return data?.rol ?? null;
}

export async function requireAdminOrRedirect({ redirectTo="/index.html" } = {}) {
  try {
    const user = await getUser();
    if (!user) { location.href="/registro.html"; return false; }

    const tableRole = await getRoleFromDB(user.id);
    const metaRole = user.app_metadata?.role || user.user_metadata?.role;
    const role = tableRole || metaRole;

    if (role !== "admin") { location.href = redirectTo; return false; }
    return true;
  } catch (e) {
    console.error("Guard admin falló:", e);
    location.href = redirectTo;
    return false;
  }
}
