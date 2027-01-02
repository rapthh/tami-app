"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { Account } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import {
  amountText,
  dateString,
  dayLabel,
  formatSigned,
  categoryOrder,
  groupByDay,
  matches,
  MIN_MONTH,
  NO_FILTERS,
  accountChoices,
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
import { Input } from "../ui/input";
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

  const [filters, setFilters] = useState({ ...NO_FILTERS, kind: initialFilter });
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
      setFilters(NO_FILTERS);
      if (new URLSearchParams(location.search).has("jenis")) window.history.replaceState(null, "", "/transaksi");
    }
    document.addEventListener("click", reset, true);
    return () => document.removeEventListener("click", reset, true);
  }, []);

  const visible = (rows ?? []).filter((t) => !t.archived_at);
  const archived = (rows ?? []).filter((t) => t.archived_at).sort((a, b) => b.archived_at!.localeCompare(a.archived_at!));
  const filtered = visible.filter((t) => matches(t, filters, accounts, categories));
  const days = groupByDay(filtered);
  const sum = (kind: Type) => visible.filter((t) => t.kind === kind).reduce((total, t) => total + t.amount, 0);
  const income = sum("income");
  const expense = sum("expense");
  const filtering = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  // Hanya yang dipakai di bulan ini (dan pilihan yang sedang aktif), supaya daftarnya pendek.
  const usedCategories = categories
    .filter((c) => c.id === filters.category || visible.some((t) => t.category_id === c.id))
    .sort(categoryOrder);
  const usedAccounts = accountChoices(accounts, [filters.account]).filter(
    (a) => a.id === filters.account || visible.some((t) => t.account_id === a.id || t.to_account_id === a.id),
  );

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

  /** Saringan dilepas sesudah menyimpan atau memulihkan, supaya barisnya pasti kelihatan. */
  const reveal = () => setFilters(NO_FILTERS);

  async function restore(id: string) {
    setStatus("");
    const error = await run(() => setTransactionArchived(id, false), {}, rejection("pulih"));
    if (error) return error;
    reveal();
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
            title="Nggak ada yang cocok"
            description={`Coba ubah kata cari atau saringannya. Yang dicari cuma ${monthLabel(shown)}.`}
            action={
              <Button variant="secondary" onClick={reveal}>
                Lihat semua
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-4 lg:gap-0 lg:divide-y lg:divide-lavender">
          {days.map((day) => (
            <section key={day.date} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-sm font-semibold text-muted lg:hidden">
                <h2>{dayLabel(day.date, today)}</h2>
                {day.total !== null && <span className="tabular-nums">{formatSigned(day.total)}</span>}
              </div>
              <Card padding="p-0" className="lg:rounded-none lg:border-0 lg:shadow-none">
                <ul className="divide-y divide-lavender">
                  {day.transactions.map((transaction) => (
                    <TransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      accounts={accounts}
                      categories={categories}
                      table
                      onClick={() => openSheet(transaction, transaction.kind)}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
          </div>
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

      {/* 1024 ke atas (acuan daftar_transaksi): hero arus kas, Pemasukan vs Pengeluaran, lalu satu card tabel. */}
      <div className="hidden lg:grid lg:grid-cols-2 lg:gap-4">
        <div className="latar-header on-header relative flex flex-col items-start gap-2 overflow-hidden rounded-card p-6 text-white">
          <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-8 size-44 rounded-full bg-white/10" />
          <p className="rounded-full bg-ink/40 px-4 py-1 text-xs font-medium">Arus kas bersih • {monthLabel(shown)}</p>
          <p className="font-display text-2xl font-bold tabular-nums">{failed || cash === null ? "Belum kebaca" : formatSigned(cash)}</p>
          <div className="relative mt-auto flex gap-2 pt-2">
            <Button variant="secondary" icon="add" onClick={() => openSheet(null, "expense")}>
              Tambah
            </Button>
            <Button variant="secondary" icon="swap_horiz" onClick={() => openSheet(null, "transfer")}>
              Transfer
            </Button>
          </div>
        </div>
        <Card padding="p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">Pemasukan vs Pengeluaran</h2>
            <span className="rounded-full bg-lavender px-4 py-1 text-xs font-semibold tabular-nums">Selisih {formatSigned(income - expense)}</span>
          </div>
          {(
            [
              ["Pemasukan", income, "bg-income", "text-income-strong", "+"],
              ["Pengeluaran", expense, "bg-expense", "text-expense-strong", "-"],
            ] as const
          ).map(([label, value, bar, text, sign]) => (
            <div key={label} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-sm font-semibold">
                <span>{label}</span>
                <span className={`tabular-nums ${text}`}>
                  {value > 0 && sign}
                  {formatRupiah(value)}
                </span>
              </div>
              <div aria-hidden="true" className="batang h-4 overflow-hidden rounded-full bg-bg">
                <div className={`isi-tumbuh h-full rounded-full ${bar}`} style={{ width: `${(value / Math.max(income, expense, 1)) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Card className="lg:hidden">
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

      <div className="contents lg:flex lg:flex-col lg:gap-2 lg:rounded-card lg:border lg:border-line/40 lg:bg-surface lg:p-4 lg:shadow-card">
      <div className="contents lg:flex lg:items-center lg:gap-4">
      <Card className="lg:w-48 lg:shrink-0 lg:border-0 lg:p-0 lg:shadow-none">
        <div className="flex flex-col gap-4">
          <div className="hidden lg:block lg:[&_label]:sr-only">
            <Select label="Bulan" value={shown} onChange={(event) => goTo(event.target.value)}>
              {Array.from({ length: 24 }, (_, i) => shiftMonth(maxMonth, -i))
                .concat(shown < shiftMonth(maxMonth, -23) ? [shown] : [])
                .filter((option) => option >= MIN_MONTH)
                .map((option) => (
                  <option key={option} value={option}>
                    {monthLabel(option)}
                  </option>
                ))}
            </Select>
          </div>
          <div className="flex h-11 items-center justify-between gap-2 lg:hidden">
            {arrow(-1, "Bulan sebelumnya")}
            <p aria-live="polite" className="min-w-0 truncate text-sm font-semibold">
              {monthLabel(shown)}
            </p>
            {arrow(1, "Bulan berikutnya")}
          </div>
        </div>
      </Card>

      {visible.length > 0 && !failed && !pending && (
        <Card className="lg:min-w-0 lg:flex-1 lg:border-0 lg:p-0 lg:shadow-none">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-2 lg:[&_label]:sr-only">
            <div className="col-span-2 lg:col-span-1">
              <Input
                label="Cari"
                type="search"
                placeholder="Catatan, kategori, akun"
                autoComplete="off"
                value={filters.query}
                onChange={(event) => setFilters({ ...filters, query: event.target.value })}
              />
            </div>
            <div className="col-span-2 lg:col-span-1">
              <Select label="Tampilkan" value={filters.kind} onChange={(event) => setFilters({ ...filters, kind: event.target.value as Type | "all" })}>
                <option value="all">Semua transaksi</option>
                {TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </div>
            <Select label="Kategori" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
              <option value="">Semua</option>
              {usedCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Select label="Akun" value={filters.account} onChange={(event) => setFilters({ ...filters, account: event.target.value })}>
              <option value="">Semua</option>
              {usedAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
            {filtering && (
              <p role="status" className="col-span-2 text-sm text-muted lg:col-span-4">
                {filtered.length} dari {visible.length} transaksi
              </p>
            )}
          </div>
        </Card>
      )}
      </div>

      {filtered.length > 0 && !failed && !pending && (
        <div aria-hidden="true" className="hidden gap-4 border-b border-lavender px-4 py-2 text-xs font-semibold text-muted lg:flex">
          <span className="w-24 shrink-0">Tanggal</span>
          <span className="flex-1">Transaksi</span>
          <span className="w-40 shrink-0">Kategori</span>
          <span className="w-40 shrink-0">Akun</span>
          <span className="w-36 shrink-0 text-right">Jumlah</span>
        </div>
      )}

      {list()}
      </div>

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
            reveal();
            focusNextRef.current = [`tx-${result.id}`];
            if (monthOf(result.date) !== shown) goTo(monthOf(result.date));
          }}
        />
      )}
    </>
  );
}
