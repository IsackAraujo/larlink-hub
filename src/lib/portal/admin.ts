import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cliente com a service role: só depois de conferir o token do portal. Nunca vai para o navegador. */
export function portalDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
