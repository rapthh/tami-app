// Hitungan murni halaman Analytics (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`.
import type { Category, Transaction } from "./transactions";

type Row = Pick<Transaction, "kind" | "amount" | "account_id" | "category_id" | "archived_at" | "adjustment">;

/** Yang dihitung: pemasukan dan pengeluaran aktif, bukan penyesuaian saldo. `account` "" = semua akun. */
export const counted = <T extends Omit<Row, "category_id">>(rows: readonly T[], account = "") =>
  rows.filter((t) => t.kind !== "transfer" && !t.adjustment && !t.archived_at && (!account || t.account_id === account));

export function totals(rows: readonly Pick<Row, "kind" | "amount">[]) {
  let income = 0;
  let expense = 0;
  for (const t of rows) {
    if (t.kind === "income") income += t.amount;
    else if (t.kind === "expense") expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export type Slice = { name: string; amount: number; percent: number };

/** Pengeluaran per kategori, terbesar dulu. Lebih dari 5 kategori: sisanya digabung jadi satu. */
export function byCategory(rows: readonly Row[], categories: readonly Pick<Category, "id" | "name">[]): Slice[] {
  const sums = new Map<string | null, number>();
  for (const t of rows) if (t.kind === "expense") sums.set(t.category_id, (sums.get(t.category_id) ?? 0) + t.amount);
  const all = [...sums]
    .map(([id, amount]) => ({ name: categories.find((c) => c.id === id)?.name ?? "Tanpa kategori", amount }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  const top = all.length > 5 ? [...all.slice(0, 4), { name: "Kategori lain", amount: all.slice(4).reduce((sum, c) => sum + c.amount, 0) }] : all;
  const total = top.reduce((sum, c) => sum + c.amount, 0);
  return top.map((c) => ({ ...c, percent: (c.amount / total) * 100 }));
}

export type Recorded = Pick<Row, "kind" | "amount"> & { created_by: string | null };

/**
 * Ringkasan per anggota menurut siapa yang mencatat. Urutannya ikut daftar anggota (bukan peringkat nominal).
 * Catatan dari yang sudah keluar atau tanpa pencatat dikumpulkan di `others`.
 */
export function byMember<M extends { user_id: string }>(rows: readonly Recorded[], members: readonly M[]) {
  const summary = (list: readonly Recorded[]) => ({ ...totals(list), count: list.length });
  const known = new Set<string | null>(members.map((m) => m.user_id));
  return {
    members: members.map((member) => ({ member, ...summary(rows.filter((t) => t.created_by === member.user_id)) })),
    others: summary(rows.filter((t) => !known.has(t.created_by))),
  };
}
