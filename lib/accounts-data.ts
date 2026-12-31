import { cache } from "react";
import type { Account } from "./accounts";
import { serverClient } from "./supabase/server";

/** Kode error API/Postgres untuk "tabel atau view-nya belum ada". */
const MISSING = ["PGRST205", "42P01"];

/**
 * Semua akun di space Personal, termasuk yang diarsipkan. Aksesnya dijaga RLS.
 * null = gagal dibaca; jangan pernah dianggap kosong. cache(): sekali per request.
 */
export const getAccounts = cache(async (): Promise<Account[] | null> => {
  const supabase = await serverClient();
  if (!supabase) return null;
  const [spaces, balances] = await Promise.all([
    supabase
      .from("spaces")
      .select("accounts(id, kind, name, opening_balance, archived_at, created_at)")
      .eq("kind", "personal")
      .maybeSingle(),
    supabase.from("account_balances").select("account_id, balance"),
  ]);
  const { data, error } = spaces;
  if (error || !data) {
    console.error("Gagal membaca akun:", error?.code ?? "space Personal tidak ada");
    return null;
  }
  // shortcut: sebelum SQL potongan 4 dijalankan belum ada transaksi, jadi saldo = saldo awal. Buang sesudah jalan.
  const missing = balances.error !== null && MISSING.includes(balances.error.code);
  if (balances.error && !missing) {
    console.error("Gagal membaca saldo:", balances.error.code);
    return null;
  }
  const byId = new Map(balances.data?.map((row) => [row.account_id, Number(row.balance)]));
  const accounts = (data.accounts as Omit<Account, "balance">[]).map((account) => ({
    ...account,
    balance: missing ? account.opening_balance : byId.get(account.id),
  }));
  // Akun tanpa saldo (baru dibuat di sela dua bacaan) lebih baik gagal daripada angkanya salah.
  if (accounts.some((account) => account.balance === undefined)) return null;
  return accounts as Account[];
});
