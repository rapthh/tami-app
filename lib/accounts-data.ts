import { cache } from "react";
import type { Account, Portion } from "./accounts";
import { activeSpace } from "./spaces-data";
import type { Transaction } from "./transactions";

type Row = Omit<Account, "balance" | "spaces">;

/** Semua akun user beserta jatah tiap space. null = gagal dibaca; jangan pernah dianggap kosong. */
export const getAllAccounts = cache(async (): Promise<(Account & { spaces: Portion[] })[] | null> => {
  const context = await activeSpace();
  if (!context) return null;
  const [accounts, links, portions, totals] = await Promise.all([
    context.supabase.from("accounts").select("id, kind, name, opening_balance, archived_at, created_at"),
    context.supabase.from("account_spaces").select("account_id, space_id, share"),
    context.supabase.from("space_balances").select("account_id, space_id, balance"),
    context.supabase.from("account_balances").select("account_id, balance"),
  ]);
  const error = accounts.error ?? links.error ?? portions.error ?? totals.error;
  if (error) {
    console.error("Gagal membaca akun:", error.code);
    return null;
  }
  const total = new Map(totals.data!.map((row) => [row.account_id, Number(row.balance)]));
  const portion = new Map(portions.data!.map((row) => [`${row.account_id}/${row.space_id}`, Number(row.balance)]));
  const result = (accounts.data as Row[]).map((account) => ({
    ...account,
    balance: total.get(account.id),
    spaces: links
      .data!.filter((link) => link.account_id === account.id)
      .map((link) => ({ space_id: link.space_id as string, share: Number(link.share), balance: portion.get(`${account.id}/${link.space_id}`) })),
  }));
  // Saldo yang belum ada (baru dibuat di sela dua bacaan) lebih baik gagal daripada angkanya salah.
  if (result.some((a) => a.balance === undefined || a.spaces.some((s) => s.balance === undefined))) return null;
  return result as (Account & { spaces: Portion[] })[];
});

/**
 * Akun di space yang sedang dibuka, termasuk yang diarsipkan. `balance` dan `opening_balance` adalah jatah space ini,
 * jadi total, form, dan peringatan saldo otomatis memakai angka space ini.
 */
export const getAccounts = cache(async (): Promise<Account[] | null> => {
  const [context, all] = await Promise.all([activeSpace(), getAllAccounts()]);
  if (!context || !all) return null;
  return all.flatMap(({ spaces, ...account }) => {
    const here = spaces.find((item) => item.space_id === context.spaceId);
    return here ? [{ ...account, opening_balance: here.share, balance: here.balance }] : [];
  });
});

/** Rincian hitungan per akun dan transaksi terbaru lintas space, untuk detail akun. */
export async function getAccountActivity() {
  const context = await activeSpace();
  if (!context) return null;
  const [sums, recent] = await Promise.all([
    context.supabase.from("account_sums").select("account_id, income, expense, transfer"),
    context.supabase
      .from("transactions")
      .select("id, kind, amount, date, account_id, to_account_id, note, space_id")
      .is("archived_at", null)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (sums.error || recent.error) return null;
  return {
    sums: sums.data as { account_id: string; income: number; expense: number; transfer: number }[],
    recent: recent.data as (Pick<Transaction, "id" | "kind" | "amount" | "date" | "account_id" | "to_account_id" | "note"> & { space_id: string })[],
  };
}
