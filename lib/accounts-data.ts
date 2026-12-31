import { cache } from "react";
import type { Account } from "./accounts";
import { serverClient } from "./supabase/server";

/**
 * Semua akun di space Personal, termasuk yang diarsipkan. Aksesnya dijaga RLS.
 * null = gagal dibaca; jangan pernah dianggap kosong. cache(): sekali per request.
 */
export const getAccounts = cache(async (): Promise<Account[] | null> => {
  const supabase = await serverClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("spaces")
    .select("accounts(id, kind, name, opening_balance, archived_at, created_at)")
    .eq("kind", "personal")
    .maybeSingle();
  if (error || !data) {
    console.error("Gagal membaca akun:", error?.code ?? "space Personal tidak ada");
    return null;
  }
  return data.accounts as Account[];
});
