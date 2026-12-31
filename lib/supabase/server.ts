import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { supabaseEnv } from "./env";

/** Client Supabase dengan sesi dari cookie, untuk Server Component dan Server Action. null = env belum diisi. */
export async function serverClient() {
  const store = await cookies();
  if (!supabaseEnv) return null;
  return createServerClient(supabaseEnv.url, supabaseEnv.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // Server Component tidak bisa menulis cookie; sesi diperbarui di proxy.ts.
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {}
      },
    },
  });
}

/**
 * Nama dan email dari sesi, untuk Server Component; null = belum login.
 * Tanda tangan token diperiksa, bukan sekadar ada cookie. cache(): sekali per request.
 */
export const sessionUser = cache(async () => {
  const supabase = await serverClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  // user_metadata bisa diisi bebas oleh pemilik akun: hanya untuk ditampilkan, dan tipenya dicek.
  const name: unknown = data.claims.user_metadata?.full_name;
  return { name: typeof name === "string" ? name.trim() : "", email: data.claims.email ?? "" };
});

export const isLoggedIn = async () => Boolean(await sessionUser());
