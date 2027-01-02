import { cache } from "react";
import type { Account, Portion } from "./accounts";
import { activeSpace } from "./spaces-data";
import type { Transaction } from "./transactions";

type Row = Omit<Account, "balance" | "spaces">;

/** Semua akun user beserta jatah tiap space. null = gagal dibaca; jangan pernah dianggap kosong. */
export const getAllAccounts = cache(async (): Promise<(Account & { spaces: Portion[] })[] | null> => {
  const context = await activeSpace();
  if (!context) return null;
  const [accounts, links, portions, totals, visible] = await Promise.all([
    context.supabase.from("accounts").select("id, kind, name, opening_balance, archived_at, created_at"),
    // Yang ditutup (pemiliknya pernah keluar dari space itu) tidak ikut. geser = penyeimbang dari masa itu.
    context.supabase.from("account_spaces").select("account_id, space_id, share, geser").is("closed_at", null),
    context.supabase.from("space_balances").select("account_id, space_id, balance"),
    context.supabase.from("account_balances").select("account_id, balance"),
    context.supabase.from("space_accounts").select("id, space_id, kind, name, created_at, archived_at, mine, share, balance"),
  ]);
  const error = accounts.error ?? links.error ?? portions.error ?? totals.error ?? visible.error;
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
      .map((link) => ({ space_id: link.space_id as string, share: Number(link.share) - Number(link.geser), balance: portion.get(`${account.id}/${link.space_id}`) })),
  }));
  // Saldo yang belum ada (baru dibuat di sela dua bacaan) lebih baik gagal daripada angkanya salah.
  if (result.some((a) => a.balance === undefined || a.spaces.some((s) => s.balance === undefined))) return null;
  // Dompet anggota lain: tabel accounts tidak memberikannya, cuma bagian tiap space lewat view.
  const others = new Map<string, Account & { spaces: Portion[] }>();
  for (const row of visible.data!) {
    if (row.mine) continue;
    const portion = { space_id: row.space_id as string, share: Number(row.share), balance: Number(row.balance), archived_at: row.archived_at as string | null };
    const known = others.get(row.id);
    if (known) {
      known.spaces.push(portion);
      known.balance += portion.balance;
      known.opening_balance += portion.share;
      known.archived_at = known.archived_at && portion.archived_at;
    } else {
      const { id, kind, name, created_at } = row as unknown as Row;
      others.set(id, { id, kind, name, created_at, mine: false, archived_at: portion.archived_at, balance: portion.balance, opening_balance: portion.share, spaces: [portion] });
    }
  }
  return [...(result as (Account & { spaces: Portion[] })[]), ...others.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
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
    return here ? [{ ...account, archived_at: here.archived_at ?? account.archived_at, opening_balance: here.share, balance: here.balance }] : [];
  });
});

type Recent = Pick<Transaction, "id" | "kind" | "amount" | "date" | "account_id" | "to_account_id" | "note" | "adjustment"> & { space_id: string };
const RECENT_MAX = 100;

/** Rincian hitungan dan riwayat tiap akun aktif milik sendiri, lintas space, untuk detail akun. */
export async function getAccountActivity() {
  const [context, all] = await Promise.all([activeSpace(), getAllAccounts()]);
  if (!context || !all) return null;
  const ids = all.filter((account) => account.mine !== false && !account.archived_at).map((account) => account.id);
  const [sums, ...lists] = await Promise.all([
    context.supabase.from("account_sums").select("account_id, income, expense, transfer, adjustment"),
    // Satu bacaan per akun: akun yang ramai tidak menggusur riwayat akun lain.
    ...ids.map((id) =>
      context.supabase
        .from("transactions")
        .select("id, kind, amount, date, account_id, to_account_id, note, space_id, adjustment")
        .or(`account_id.eq.${id},to_account_id.eq.${id}`)
        .is("archived_at", null)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(RECENT_MAX),
    ),
  ]);
  if (sums.error || lists.some((list) => list.error)) return null;
  const spent = new Map(sums.data.map((row) => [row.account_id, Number(row.expense)]));
  return {
    sums: sums.data as { account_id: string; income: number; expense: number; transfer: number; adjustment: number }[],
    history: Object.fromEntries(
      ids.map((id, i) => {
        const rows = lists[i].data as Recent[];
        const seen = rows.filter((t) => t.account_id === id && t.kind === "expense" && !t.adjustment).reduce((sum, t) => sum + t.amount, 0);
        // Hitungan mencakup semua transaksi, riwayat cuma space yang masih diikuti.
        return [id, { rows: rows.slice(0, 6), hidden: rows.length < RECENT_MAX && (spent.get(id) ?? 0) > seen }];
      }),
    ),
  };
}
