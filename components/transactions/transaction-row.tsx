"use client";

import type { Account } from "@/lib/accounts";
import { AMOUNT_COLOR, amountText, rowText, type Category, type Transaction } from "@/lib/transactions";
import { PRESSABLE, ROW } from "../list-row";
import { MenuRow } from "../menu-row";

type Props = {
  transaction: Transaction;
  accounts: Account[];
  categories: Category[];
  /** Pengganti keterangan bawaan (Beranda menambahkan tanggal). */
  description?: string;
  onClick: () => void;
};

/** Satu baris transaksi (DESIGN.md 11.2), ditaruh di dalam <ul>. Nominal tidak pernah dipotong. */
export function TransactionRow({ transaction, accounts, categories, description, onClick }: Props) {
  const row = rowText(transaction, accounts, categories);
  return (
    <li className="group/row">
      <button
        type="button"
        id={`tx-${transaction.id}`}
        onClick={onClick}
        className={`${ROW} ${PRESSABLE} scroll-mb-24 group-first/row:rounded-t-card group-last/row:rounded-b-card`}
      >
        <MenuRow
          icon={row.icon}
          tone={row.tone}
          title={<span className="block truncate">{row.title}</span>}
          description={<span className="block truncate">{description ?? row.description}</span>}
        />
        <span className={`shrink-0 text-sm font-semibold tabular-nums ${AMOUNT_COLOR[transaction.kind]}`}>
          {amountText(transaction)}
        </span>
      </button>
    </li>
  );
}
