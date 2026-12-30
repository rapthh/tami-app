import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/** Untuk Server Component. Tanda tangan token diperiksa, bukan sekadar ada cookie. */
export async function isLoggedIn() {
  const store = await cookies();
  if (!supabaseEnv) return false;
  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
    // Server Component tidak bisa menulis cookie; sesi diperbarui di proxy.ts.
    cookies: { getAll: () => store.getAll(), setAll: () => {} },
  });
  const { data } = await supabase.auth.getClaims();
  return Boolean(data?.claims);
}
