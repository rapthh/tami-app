"use client";

import { startTransition, useRef, useState, useSyncExternalStore } from "react";
import type { Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { doneThisPeriod, FREQUENCIES, period, recentPeriods, savedTotal, type Deposit, type Frequency, type Savings } from "@/lib/savings";
import { setSavingsArchived } from "@/lib/savings-actions";
import { dateString, longDate, monthLabel, monthOf, shiftMonth, shortDate } from "@/lib/transactions";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { HeaderFigure } from "../header-total";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { DepositSheet, SavingsSheet } from "./savings-sheets";

const noSubscribe = () => () => {};

const EVERY: Record<Frequency, [every: string, unit: string, now: string]> = {
  daily: ["Setiap hari", "hari", "hari ini"],
  weekly: ["Setiap minggu", "minggu", "minggu ini"],
  monthly: ["Setiap bulan", "bulan", "bulan ini"],
};
/** "2 Jan", "28 Des" (Senin minggunya), "Des". */
const periodLabel = (key: string) => (key.length === 7 ? monthLabel(key).slice(0, 3) : shortDate(key));

type Props = { savings: Savings[]; deposits: Deposit[]; accounts: Account[]; serverToday: string };
type Sheet = { key: number; open: boolean; id: string | null; deposit: boolean };

/** Halaman Jadwal: tabungan, check-in, dan kalender setoran (DESIGN.md 19). */
export function SavingsPage({ savings, deposits, accounts, serverToday }: Props) {
  const today = useSyncExternalStore(noSubscribe, () => dateString(new Date()), () => serverToday);
  const [sheet, setSheet] = useState<Sheet>();
  const [status, setStatus] = useState("");
  const saved = useRef("");
  // null = ikut hari ini.
  const [view, setView] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const active = savings.filter((item) => !item.archived_at);
  const archived = savings.filter((item) => item.archived_at);
  const live = deposits.filter((d) => active.some((item) => item.id === d.savings_id));
  const total = savedTotal(live);
  const current = savings.find((item) => item.id === sheet?.id) ?? null;

  const openSheet = (id: string | null, deposit = false) => {
    setStatus("");
    setSheet((previous) => ({ key: (previous?.key ?? 0) + 1, open: true, id, deposit }));
  };
  const close = () => setSheet((previous) => previous && { ...previous, open: false });
  const common = {
    onClose: close,
    onClosed: () => setStatus(saved.current),
    onSaved: (message: string) => {
      saved.current = message;
      startTransition(close);
    },
  };

  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? "?";
  // Jadwal yang sudah mulai tapi periode berjalannya belum ada setoran.
  const due = active.filter((item) => item.frequency && item.start_date <= today && !doneThisPeriod(item, live, today));

  // Kalender, Senin di kolom pertama.
  const month = view ?? monthOf(today);
  const day = picked ?? today;
  const onDay = live.filter((d) => d.date === day);
  const [year, number] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const blank = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const marked = new Set(live.map((d) => d.date));

  return (
    <>
      <HeaderFigure text={formatRupiah(total)} />

      {due.length > 0 && (
        <div className="flex items-center gap-2 rounded-card border border-line/40 bg-blue p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
            <Icon name="notifications" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold wrap-anywhere">
              {due[0].name} belum nabung {EVERY[due[0].frequency!][2]}
            </p>
            <p className="text-xs text-muted">{due.length > 1 ? `Ada ${due.length - 1} jadwal lain yang juga belum.` : "Pengingat ringan aja, setor kapan pun sempat."}</p>
          </div>
          <Button variant="secondary" className="shrink-0" onClick={() => openSheet(due[0].id, true)}>
            Setor<span className="sr-only"> ke {due[0].name}</span>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_300px] lg:items-start">
        <div className="flex flex-col gap-4 lg:col-start-1">
          {active.length === 0 ? (
            <EmptyState
              icon="savings"
              title="Belum ada tabungan"
              description="Bikin tabungan, pilih akun tempat nyimpannya, lalu setor manual kapan aja."
              action={
                <Button icon="add" onClick={() => openSheet(null)}>
                  Buat tabungan
                </Button>
              }
            />
          ) : (
            <>
              {active.map((item) => {
                const done = doneThisPeriod(item, live, today);
                const own = live.filter((d) => d.savings_id === item.id);
                const periods = item.frequency ? recentPeriods(item.frequency, item.start_date, today) : [];
                return (
                  <div key={item.id} className="overflow-hidden rounded-card border border-line/40 bg-surface shadow-card">
                    <button type="button" onClick={() => openSheet(item.id)} className="latar-hero flex w-full cursor-pointer flex-col gap-2 p-4 text-left focus-visible:-outline-offset-2 lg:p-6">
                      <span className="flex w-full items-start justify-between gap-2">
                        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender text-ink lg:bg-ink/30 lg:text-white">
                          <Icon name="event_repeat" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-base font-semibold">{item.name}</span>
                          <span className="block text-xs text-muted lg:text-white">
                            {item.frequency ? `Mulai ${longDate(item.start_date)} • ${EVERY[item.frequency][0]}` : "Tanpa jadwal"}
                          </span>
                        </span>
                        {item.frequency && (
                          <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${done ? "bg-income text-white" : "bg-lavender text-ink"}`}>
                            <span aria-hidden="true" className="size-2 rounded-full bg-current" />
                            {done ? "Sudah nabung" : "Belum nabung"}
                          </span>
                        )}
                      </span>
                      <span className="flex w-full flex-wrap items-end justify-between gap-2">
                        <span className="block lg:rounded-tile lg:bg-ink/30 lg:px-4 lg:py-2">
                          <span className="block text-xs text-muted lg:text-white">Total terkumpul</span>
                          <span className="font-display text-xl font-bold tabular-nums lg:text-2xl">{formatRupiah(savedTotal(own))}</span>
                        </span>
                        <span className="flex min-w-0 flex-wrap gap-2 text-xs">
                          {item.frequency && item.amount && (
                            <span className="rounded-full bg-lavender px-4 py-1 tabular-nums lg:bg-ink/30">
                              {formatRupiah(item.amount)} / {EVERY[item.frequency][1]}
                            </span>
                          )}
                          <span className="max-w-full truncate rounded-full bg-lavender px-4 py-1 lg:bg-ink/30">{item.accountIds.map(nameOf).join(", ")}</span>
                        </span>
                      </span>
                    </button>
                    <div className="flex flex-col gap-2 p-4">
                      {periods.length > 0 && (
                        <>
                          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line/40 pb-2">
                            <div>
                              <h3 className="font-display text-base font-semibold">Check-in {FREQUENCIES[item.frequency!].toLowerCase()}</h3>
                              <p className="text-xs text-muted">5 periode terakhir</p>
                            </div>
                            <p aria-hidden="true" className="flex items-center gap-2 text-xs text-muted">
                              <span className="size-2 rounded-full bg-income" /> Sudah
                              <span className="size-2 rounded-full bg-line" /> Belum
                            </p>
                          </div>
                          <ul className="grid grid-cols-5 gap-2 text-center text-xs">
                            {periods.map((key) => {
                              const sum = savedTotal(own.filter((d) => period(d.date, item.frequency!) === key));
                              return (
                                <li key={key} className="flex min-w-0 flex-col items-center gap-1">
                                  <span className="text-muted">{periodLabel(key)}</span>
                                  <span aria-hidden="true" className={`flex size-8 items-center justify-center rounded-full ${sum ? "bg-income text-white" : "bg-lavender text-muted"}`}>
                                    {sum ? <Icon name="check_circle" size={16} /> : "–"}
                                  </span>
                                  <span className="max-w-full truncate tabular-nums">{sum ? formatRupiah(sum) : "Belum"}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                      <Button variant="secondary" className="self-end" onClick={() => openSheet(item.id, true)}>
                        Setor<span className="sr-only"> ke {item.name}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </>
          )}
          {archived.length > 0 && (
            <ArchivedCard
              unit="tabungan"
              resetKey={sheet?.key ?? 0}
              onRestore={(id) => run(() => setSavingsArchived(id, false), { lebih: "Belum bisa dipulihkan, saldo akun tujuannya udah nggak cukup. Catat pemasukan dulu, lalu coba lagi." })}
              items={archived.map((item) => ({
                id: item.id,
                icon: "savings",
                tone: "line",
                title: item.name,
                description: formatRupiah(savedTotal(deposits.filter((d) => d.savings_id === item.id))),
                restoreLabel: `Pulihkan ${item.name}`,
              }))}
            />
          )}
        </div>

        {/* 1024 ke atas: di baris sendiri paling atas, jadi kartu dan kalender sejajar. */}
        {active.length > 0 && (
          <Button icon="add" className="self-start lg:col-span-2 lg:row-start-1 lg:justify-self-end" onClick={() => openSheet(null)}>
            Buat tabungan
          </Button>
        )}

        <div className="flex flex-col gap-4 lg:col-start-2">
          <Card>
            <div className="flex items-center justify-between gap-1">
              <button type="button" aria-label="Bulan sebelumnya" onClick={() => setView(shiftMonth(month, -1))} className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line/40 bg-bg hover:bg-lavender">
                <Icon name="chevron_left" />
              </button>
              <h2 className="font-display text-base font-semibold">{monthLabel(month)}</h2>
              <button type="button" aria-label="Bulan berikutnya" onClick={() => setView(shiftMonth(month, 1))} className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line/40 bg-bg hover:bg-lavender">
                <Icon name="chevron_right" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {["S", "S", "R", "K", "J", "S", "M"].map((name, i) => (
                <span key={i} aria-hidden="true" className="text-muted">
                  {name}
                </span>
              ))}
              {Array.from({ length: blank }, (_, i) => (
                <span key={`kosong-${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const date = `${month}-${String(i + 1).padStart(2, "0")}`;
                return (
                  <button
                    key={date}
                    type="button"
                    aria-pressed={date === day}
                    aria-label={`${longDate(date)}${marked.has(date) ? ", ada setoran" : ""}`}
                    onClick={() => setPicked(date)}
                    className={`flex h-9 cursor-pointer items-center justify-center rounded-full tabular-nums ${marked.has(date) ? "bg-income font-semibold text-white" : "hover:bg-lavender"} ${date === day ? "border-2 border-ink" : date === today ? "border border-primary" : ""}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-line/40 pt-2">
              <p className="flex items-center gap-2 text-xs text-muted">
                <span aria-hidden="true" className="size-2 rounded-full bg-income" />
                Ada setoran
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  setView(null);
                  setPicked(null);
                }}
              >
                Hari ini
              </Button>
            </div>
          </Card>
          <div className="flex flex-col gap-2 rounded-card bg-lavender p-4">
            <h2 className="font-display text-base font-semibold">Setoran {shortDate(day)}</h2>
            {onDay.length === 0 ? (
              <p className="text-sm text-muted">Belum ada setoran.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {onDay.map((d) => (
                  <li key={d.id} className="flex items-center gap-2 rounded-tile bg-surface p-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{active.find((item) => item.id === d.savings_id)?.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {d.from_account_id === d.to_account_id ? `Ditandai di ${nameOf(d.to_account_id)}` : `${nameOf(d.from_account_id)} ke ${nameOf(d.to_account_id)}`}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-income px-2 py-1 text-xs font-medium text-white tabular-nums">+{formatRupiah(d.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet &&
        (sheet.deposit && current ? (
          <DepositSheet key={sheet.key} item={current} accounts={accounts} open={sheet.open} {...common} />
        ) : (
          <SavingsSheet
            key={sheet.key}
            item={current}
            deposits={live}
            accounts={accounts}
            open={sheet.open}
            onDeposit={() => current && openSheet(current.id, true)}
            {...common}
          />
        ))}
    </>
  );
}
