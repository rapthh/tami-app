"use client";

import type { Account } from "@/lib/accounts";
import { AMOUNT_COLOR, amountText, longDate, rowText, type Category, type Transaction } from "@/lib/transactions";
import { PRESSABLE, ROW } from "../list-row";
import { MenuRow } from "../menu-row";

type Props = {
  transaction: Transaction;
  accounts: Account[];
  categories: Category[];
  /** Pengganti keterangan bawaan (Beranda menambahkan tanggal). */
  description?: string;
  onClick: () => void;
  /** 1024 ke atas jadi baris tabel: tanggal, transaksi, kategori, akun, jumlah. */
  table?: boolean;
};

/** Satu baris transaksi (DESIGN.md 11.2), ditaruh di dalam <ul>. Nominal tidak pernah dipotong. */
export function TransactionRow({ transaction, accounts, categories, description, onClick, table }: Props) {
  const row = rowText(transaction, accounts, categories);
  return (
    <li className="group/row">
      <button
        type="button"
        id={`tx-${transaction.id}`}
        data-baris
        onClick={onClick}
        className={`${ROW} ${PRESSABLE} scroll-mb-24 group-first/row:rounded-t-card group-last/row:rounded-b-card ${table ? "lg:min-h-14 lg:rounded-none lg:py-2" : ""}`}
      >
        {table && <span className="hidden w-24 shrink-0 text-xs text-muted lg:block">{longDate(transaction.date)}</span>}
        <MenuRow
          icon={row.icon}
          tone={row.tone}
          title={<span className="block truncate">{row.title}</span>}
          // Di baris tabel, kategori dan akun sudah punya kolom sendiri.
          description={<span className={`block truncate ${table && !transaction.adjustment ? "lg:hidden" : ""}`}>{description ?? row.description}</span>}
        />
        {table && (
          <>
            <span className="hidden w-40 shrink-0 lg:block">
              <span className="inline-block max-w-full truncate rounded-full bg-lavender px-2 py-1 text-xs font-medium">
                {transaction.adjustment ? "Penyesuaian" : transaction.kind === "transfer" ? "Transfer" : (categories.find((c) => c.id === transaction.category_id)?.name ?? "Tanpa kategori")}
              </span>
            </span>
            <span className="hidden w-40 shrink-0 truncate text-sm lg:block">{row.account}</span>
          </>
        )}
        <span className={`shrink-0 text-sm font-semibold tabular-nums ${table ? "lg:w-36 lg:text-right" : ""} ${AMOUNT_COLOR[transaction.kind]}`}>
          {amountText(transaction)}
        </span>
      </button>
    </li>
  );
}
