// Aturan saldo kurang (DESIGN.md 11.1). Yang memutuskan database (supabase/migrations);
// di sini hanya peringatan awal dan teks penolakannya.
import type { Account } from "./accounts.ts";
import { formatRupiah } from "./format.ts";
import type { Transaction } from "./transactions.ts";

/** Penolakan `saldo_kurang`: nama akun, kekurangannya, dan apakah akunnya diarsipkan. */
/** `space` terisi kalau yang kurang jatah space itu, bukan seluruh akunnya. */
export type Shortage = { akun: string; kurang: number; arsip: boolean; space?: string | null };

/** null = error lain. */
export const shortageOf = (error: { message: string; details?: string | null }): Shortage | null =>
  error.message === "saldo_kurang" && error.details ? (JSON.parse(error.details) as Shortage) : null;

const REJECTED = {
  simpan: ["Belum disimpan. Saldo", "Cek nominal dan akunnya, atau catat pemasukan dulu."],
  akun: ["Belum disimpan. Saldo", "Naikin saldo awalnya."],
  arsip: ["Belum bisa diarsipkan. Uangnya udah kepakai, saldo", "Betulin pengeluarannya, atau catat pemasukan penggantinya dulu."],
  pulih: ["Belum bisa dipulihkan. Saldo", "Catat pemasukan dulu, lalu coba lagi."],
} as const;

export const rejection = (action: keyof typeof REJECTED) => (shortage: Shortage) => {
  const [start, advice] = REJECTED[action];
  const end = shortage.arsip ? "Akunnya lagi diarsipkan, pulihkan dulu di My Wallet." : advice;
  const name = shortage.space ? `${shortage.akun} buat ${shortage.space}` : shortage.akun;
  return `${start} ${name} bakal minus ${formatRupiah(shortage.kurang)}. ${end}`;
};

type Movement = Pick<Transaction, "kind" | "amount" | "account_id" | "to_account_id">;

const effect = (t: Movement, account: string) =>
  t.account_id === account ? (t.kind === "income" ? t.amount : -t.amount) : t.to_account_id === account ? t.amount : 0;

/**
 * Kurang berapa saldo akun asal kalau `next` disimpan menggantikan `old` (null = transaksi baru). 0 = aman.
 * Hanya yang membuat saldo turun; yang menaikkan atau tidak mengubah selalu boleh, juga kalau sudah minus.
 */
export function shortfall(
  account: Pick<Account, "id" | "balance">,
  old: Movement | null,
  next: Pick<Transaction, "kind" | "amount">,
) {
  if (next.kind === "income" || next.amount < 1) return 0;
  const change = -next.amount - (old ? effect(old, account.id) : 0);
  const after = account.balance + change;
  return change < 0 && after < 0 ? -after : 0;
}

/** Batas terkecil saldo awal: yang sudah terpakai tidak bisa ditarik lagi. Nol atau kurang = bebas. */
export const minOpening = (account: Pick<Account, "opening_balance" | "balance">) =>
  account.opening_balance - Math.max(0, account.balance);

/** Saldo akun sesudah `next` disimpan menggantikan `old` (null = transaksi baru). Untuk pratinjau di form. */
export const balanceAfter = (account: Pick<Account, "id" | "balance">, old: Movement | null, next: Movement) =>
  account.balance - (old ? effect(old, account.id) : 0) + effect(next, account.id);
