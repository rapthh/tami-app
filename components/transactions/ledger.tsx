"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { Account } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import {
  amountText,
  dateString,
  dayLabel,
  formatSigned,
  groupByDay,
  MIN_MONTH,
  monthLabel,
  monthOf,
  rowText,
  shiftMonth,
  shortDate,
  TYPES,
  type Category,
  type Transaction,
  type Type,
} from "@/lib/transactions";
import { setTransactionArchived } from "@/lib/transactions-actions";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { HeaderFigure } from "../header-total";
import { useFocusNext } from "../list-row";
import { LoadError } from "../load-error";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { Select } from "../ui/select";
import { Skeleton, SkeletonStatus } from "../ui/skeleton";
import { TransactionRow } from "./transaction-row";
import { TransactionSheet, type Saved } from "./transaction-sheet";

type Props = {
  /** Bulan yang dipilih, YYYY-MM. */
  month: string;
  /** Bulan paling akhir yang bisa dibuka. */
  maxMonth: string;
  /** Tanggal hari ini di server; di layar diganti tanggal perangkat. */
  serverToday: string;
  /** Transaksi bulan itu termasuk yang diarsipkan; null = gagal dibaca. */
  rows: Transaction[] | null;
  /** Arus kas bulan itu; null = gagal dibaca. */
  cash: number | null;
  /** Pernah mencatat, bulan apa pun. */
  recorded: boolean;
  accounts: Account[];
  categories: Category[];
  lastAccountId: string | null;
  /** Isi awal "Tampilkan", dari card Beranda (?jenis=). */
  initialFilter: Type | "all";
};

type Sheet = { key: number; open: boolean; transaction: Transaction | null; kind: Type; focusAfterArchive: string[] };

const noSubscribe = () => () => {};

/** Isi halaman Transaksi (DESIGN.md 11.2 dan 11.6). */
export function Ledger({ month, maxMonth, serverToday, rows, cash, recorded, accounts, categories, lastAccountId, initialFilter }: Props) {
  const router = useRouter();
  const [pending, startNavigation] = useTransition();
  // Nama bulan langsung berganti; isinya menyusul.
  const [optimistic, setOptimistic] = useOptimistic(month);
  // Ganti bulan saat offline: jangan pindah rute (Next akan memuat ulang penuh), tampilkan gagal di sini.
  const [offline, setOffline] = useState<string>();
  const shown = offline ?? optimistic;
  const failed = !pending && (offline !== undefined || rows === null);
  const today = useSyncExternalStore(noSubscribe, () => dateString(new Date()), () => serverToday);

  const [filter, setFilter] = useState(initialFilter);
  const [sheet, setSheet] = useState<Sheet>();
  const [status, setStatus] = useState("");
  const saved = useRef<Saved>(undefined);
  const focusNextRef = useFocusNext(pending);

  // Menu Transaksi ditekan selagi di sini: navbar bawah cuma menggulir dan sidebar tidak me-mount ulang halaman ini,
  // jadi saringan dikembalikan ke Semua (dan ?jenis= dibuang) dari sini.
  useEffect(() => {
    function reset(event: MouseEvent) {
      // Ctrl/Cmd/Shift + klik membuka tab lain; halaman ini tidak berubah.
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!(event.target as Element).closest('nav a[href="/transaksi"]')) return;
      setFilter("all");
      if (new URLSearchParams(location.search).has("jenis")) window.history.replaceState(null, "", "/transaksi");
    }
    document.addEventListener("click", reset, true);
    return () => document.removeEventListener("click", reset, true);
  }, []);

  const visible = (rows ?? []).filter((t) => !t.archived_at);
  const archived = (rows ?? []).filter((t) => t.archived_at).sort((a, b) => b.archived_at!.localeCompare(a.archived_at!));
  const filtered = filter === "all" ? visible : visible.filter((t) => t.kind === filter);
  const days = groupByDay(filtered);
  const filterName = TYPES.find((type) => type.value === filter)?.label.toLowerCase();

  function goTo(next: string) {
    if (!navigator.onLine) return setOffline(next);
    setOffline(undefined);
    startNavigation(() => {
      setOptimistic(next);
      // replace: tombol back tidak menelusuri bulan.
      router.replace(`/transaksi?bulan=${next}`, { scroll: false });
    });
  }
  const retry = () => (offline ? goTo(offline) : startNavigation(() => router.refresh()));

  function openSheet(transaction: Transaction | null, kind: Type) {
    setStatus("");
    focusNextRef.current = undefined;
    // Sesudah diarsipkan: fokus ke baris berikutnya, lalu sebelumnya, lalu tombol Pengeluaran.
    const order = days.flatMap((day) => day.transactions);
    const at = transaction ? order.findIndex((t) => t.id === transaction.id) : -1;
    const neighbors = at < 0 ? [] : [order[at + 1], order[at - 1]].flatMap((t) => (t ? [`tx-${t.id}`] : []));
    setSheet((current) => ({
      key: (current?.key ?? 0) + 1,
      open: true,
      transaction,
      kind,
      focusAfterArchive: [...neighbors, "catat-expense"],
    }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  /** Saringan kembali ke Semua kalau menyembunyikan baris yang baru disimpan atau dipulihkan. */
  const reveal = (kind: Type) => setFilter((current) => (current === "all" || current === kind ? current : "all"));

  async function restore(id: string) {
    setStatus("");
    const error = await run(() => setTransactionArchived(id, false), {}, rejection("pulih"));
    if (error) return error;
    reveal(archived.find((t) => t.id === id)!.kind);
    focusNextRef.current = [`tx-${id}`];
    setStatus("Transaksi dipulihkan");
  }

  function arrow(by: number, label: string) {
    const next = shiftMonth(shown, by);
    return (
      <button
        type="button"
        aria-label={label}
        disabled={next < MIN_MONTH || next > maxMonth}
        onClick={() => goTo(next)}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,scale] duration-(--dur-press) ease-out enabled:hover:bg-lavender enabled:active:scale-[0.97] enabled:active:bg-lavender disabled:cursor-not-allowed disabled:opacity-45"
      >
        <Icon name={by < 0 ? "chevron_left" : "chevron_right"} />
      </button>
    );
  }

  function list() {
    if (pending) {
      return (
        <SkeletonStatus>
          <Skeleton className="h-56" />
        </SkeletonStatus>
      );
    }
    if (failed) return <LoadError retry={retry} />;
    return (
      <>
        {visible.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            title={recorded ? "Bulan ini masih kosong" : "Belum ada transaksi"}
            description={
              recorded
                ? `Nggak ada transaksi di ${monthLabel(shown)}.`
                : "Mulai dari satu pengeluaran hari ini, yang kecil juga boleh."
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            title={`Nggak ada ${filterName}`}
            description={`Nggak ada ${filterName} di ${monthLabel(shown)}.`}
            action={
              <Button variant="secondary" onClick={() => setFilter("all")}>
                Lihat semua
              </Button>
            }
          />
        ) : (
          days.map((day) => (
            <section key={day.date} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-sm font-semibold text-muted">
                <h2>{dayLabel(day.date, today)}</h2>
                {day.total !== null && <span className="tabular-nums">{formatSigned(day.total)}</span>}
              </div>
              <Card padding="p-0">
                <ul className="divide-y divide-lavender">
                  {day.transactions.map((transaction) => (
                    <TransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      accounts={accounts}
                      categories={categories}
                      onClick={() => openSheet(transaction, transaction.kind)}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))
        )}
        {archived.length > 0 && (
          <ArchivedCard
            key={month}
            unit="transaksi"
            resetKey={sheet?.key ?? 0}
            onRestore={restore}
            items={archived.map((transaction) => {
              const { title, icon } = rowText(transaction, accounts, categories);
              return {
                id: transaction.id,
                icon,
                tone: "line",
                title,
                description: `${amountText(transaction)}, ${shortDate(transaction.date)}`,
                restoreLabel: `Pulihkan ${title}, ${amountText(transaction)}`,
              };
            })}
          />
        )}
      </>
    );
  }

  return (
    <>
      <HeaderFigure text={pending ? undefined : failed || cash === null ? null : formatSigned(cash)} chip={monthLabel(shown)} />

      <Card>
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-base font-semibold">Catat transaksi</h2>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                id={`catat-${type.value}`}
                onClick={() => openSheet(null, type.value)}
                className="group flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-tile text-center transition-[scale] duration-(--dur-press) ease-out active:scale-[0.97]"
              >
                <span
                  className={`flex size-12 items-center justify-center rounded-full border border-transparent transition-colors duration-(--dur-press) ease-out group-hover:border-primary ${
                    type.value === "transfer" ? "bg-blue" : "bg-lavender"
                  }`}
                >
                  <Icon name={type.icon} />
                </span>
                <span className="text-xs font-medium">{type.label}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex h-11 items-center justify-between gap-2">
            {arrow(-1, "Bulan sebelumnya")}
            <p aria-live="polite" className="min-w-0 truncate text-sm font-semibold">
              {monthLabel(shown)}
            </p>
            {arrow(1, "Bulan berikutnya")}
          </div>
          {visible.length > 0 && !failed && (
            <Select label="Tampilkan" value={filter} onChange={(event) => setFilter(event.target.value as Type | "all")}>
              <option value="all">Semua transaksi</option>
              {TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </Select>
          )}
        </div>
      </Card>

      {list()}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <TransactionSheet
          key={sheet.key}
          transaction={sheet.transaction}
          initialKind={sheet.kind}
          accounts={accounts}
          categories={categories}
          lastAccountId={lastAccountId}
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
            if (result.archived) {
              focusNextRef.current = sheet.focusAfterArchive;
              return;
            }
            reveal(result.kind);
            focusNextRef.current = [`tx-${result.id}`];
            if (monthOf(result.date) !== shown) goTo(monthOf(result.date));
          }}
        />
      )}
    </>
  );
}
