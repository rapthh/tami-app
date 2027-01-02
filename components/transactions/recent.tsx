"use client";

import Link from "next/link";
import { startTransition, useContext, useRef, useState } from "react";
import type { Account } from "@/lib/accounts";
import { rowText, shortDate, type Category, type Transaction } from "@/lib/transactions";
import { CatatContext } from "../header-total";
import { useFocusNext } from "../list-row";
import { MenuRow } from "../menu-row";
import { Card } from "../ui/card";
import { TransactionRow } from "./transaction-row";
import { TransactionSheet, type Saved } from "./transaction-sheet";

type Props = {
  /** Lima terakhir. */
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  lastAccountId: string | null;
  canEdit: boolean;
  canArchive: boolean;
  /** Beranda space baru: hanya sheet Catat, tanpa card kosong. */
  quiet?: boolean;
};

type Sheet = { key: number; open: boolean; transaction: Transaction | null; focusAfterArchive: string[] };

/** "Transaksi terbaru" di Beranda (DESIGN.md 11.7), sekaligus pemilik sheet untuk tombol Catat di header. */
export function RecentTransactions({ transactions, accounts, categories, lastAccountId, canEdit, canArchive, quiet }: Props) {
  const [sheet, setSheet] = useState<Sheet>();
  const [status, setStatus] = useState("");
  const saved = useRef<Saved>(undefined);
  const focusNextRef = useFocusNext();

  function openSheet(transaction: Transaction | null) {
    setStatus("");
    const at = transaction ? transactions.findIndex((t) => t.id === transaction.id) : -1;
    const neighbors = at < 0 ? [] : [transactions[at + 1], transactions[at - 1]].flatMap((t) => (t ? [`tx-${t.id}`] : []));
    setSheet((current) => ({
      key: (current?.key ?? 0) + 1,
      open: true,
      transaction,
      focusAfterArchive: [...neighbors, "tombol-catat", "terbaru-semua"],
    }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  // Tombol Catat ada di header (layout). Ketukan selagi halaman masih dimuat tetap terbaca di sini.
  const catat = useContext(CatatContext);
  const [handled, setHandled] = useState(0);
  if (catat !== handled) {
    setHandled(catat);
    if (catat > handled) openSheet(null);
  }

  return (
    <>
      {transactions.length === 0 ? (
        quiet ? null : (
        <Card>
          <div className="flex items-center gap-4">
            <MenuRow icon="receipt_long" title="Belum ada transaksi" description="Tekan Catat di atas buat mulai." />
          </div>
        </Card>
        )
      ) : (
        <Card padding="p-0">
          <div>
            {/* 1024 ke atas judulnya di dalam card (acuan beranda_desktop); di HP judulnya di atas card. */}
            <div className="hidden items-center justify-between gap-2 px-4 pt-4 pb-2 lg:flex">
              <h2 className="font-display text-base font-semibold">Transaksi terbaru</h2>
              <Link id="terbaru-semua" href="/transaksi" prefetch={true} className="rounded-full px-2 py-1 text-xs font-semibold text-muted hover:bg-lavender hover:text-ink">
                Lihat semua
              </Link>
            </div>
            <ul className="divide-y divide-lavender lg:grid lg:grid-cols-2 lg:gap-2 lg:divide-y-0 lg:p-4 lg:pt-0 lg:**:data-baris:rounded-tile lg:**:data-baris:bg-bg">
              {transactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  accounts={accounts}
                  categories={categories}
                  description={`${rowText(transaction, accounts, categories).account}, ${shortDate(transaction.date)}`}
                  onClick={() => openSheet(transaction)}
                />
              ))}
            </ul>
          </div>
        </Card>
      )}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <TransactionSheet
          key={sheet.key}
          transaction={sheet.transaction}
          initialKind="expense"
          accounts={accounts}
          categories={categories}
          lastAccountId={lastAccountId}
          canEdit={canEdit}
          canArchive={canArchive}
          open={sheet.open}
          onClose={closeSheet}
          onSaved={(result) => {
            saved.current = result;
            startTransition(closeSheet);
          }}
          onClosed={() => {
            const result = saved.current;
            if (!result) return;
            saved.current = undefined;
            setStatus(result.message);
            // Selain diarsipkan, fokus kembali ke pemicunya (bawaan <dialog>).
            if (result.archived) focusNextRef.current = sheet.focusAfterArchive;
          }}
        />
      )}
    </>
  );
}
