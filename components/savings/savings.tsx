"use client";

import { startTransition, useRef, useState, useSyncExternalStore } from "react";
import type { Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { doneThisPeriod, FREQUENCIES, savedTotal, type Deposit, type Savings } from "@/lib/savings";
import { setSavingsArchived } from "@/lib/savings-actions";
import { dateString, monthLabel } from "@/lib/transactions";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { HeaderFigure } from "../header-total";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { DepositSheet, SavingsSheet } from "./savings-sheets";

const noSubscribe = () => () => {};

type Props = { savings: Savings[]; deposits: Deposit[]; accounts: Account[]; serverToday: string };
type Sheet = { key: number; open: boolean; id: string | null; deposit: boolean };

/** Halaman Jadwal: tabungan, check-in, dan kalender setoran (DESIGN.md 19). */
export function SavingsPage({ savings, deposits, accounts, serverToday }: Props) {
  const today = useSyncExternalStore(noSubscribe, () => dateString(new Date()), () => serverToday);
  const [sheet, setSheet] = useState<Sheet>();
  const [status, setStatus] = useState("");
  const saved = useRef("");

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

  // Kalender bulan berjalan, Senin di kolom pertama.
  const month = today.slice(0, 7);
  const [year, number] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const blank = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const marked = new Set(live.map((d) => d.date));

  return (
    <>
      <HeaderFigure text={formatRupiah(total)} />
      <div className="latar-header hidden flex-col gap-1 rounded-card p-6 text-white lg:flex">
        <p className="text-sm font-medium">Total tabungan • {active.length} tabungan</p>
        <p className="font-display text-2xl font-bold tabular-nums">{formatRupiah(total)}</p>
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_300px] lg:items-start">
        <div className="flex flex-col gap-4">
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
                return (
                  <Card key={item.id}>
                    <button type="button" onClick={() => openSheet(item.id)} className="flex cursor-pointer flex-col gap-1 rounded-tile text-left">
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="truncate font-display text-base font-semibold">{item.name}</span>
                        {item.frequency && (
                          <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${done ? "bg-income text-white" : "bg-lavender"}`}>
                            {done ? "Sudah nabung" : "Belum nabung"}
                          </span>
                        )}
                      </span>
                      <span className="font-display text-xl font-bold tabular-nums">{formatRupiah(savedTotal(live.filter((d) => d.savings_id === item.id)))}</span>
                      <span className="text-xs text-muted">
                        {item.accountIds.map((id) => accounts.find((a) => a.id === id)?.name ?? "?").join(", ")}
                        {item.frequency && item.amount ? ` • ${formatRupiah(item.amount)} ${FREQUENCIES[item.frequency].toLowerCase()}` : " • tanpa jadwal"}
                      </span>
                    </button>
                    <Button variant="secondary" className="self-end" onClick={() => openSheet(item.id, true)}>
                      Setor
                    </Button>
                  </Card>
                );
              })}
              <Button icon="add" className="self-start" onClick={() => openSheet(null)}>
                Buat tabungan
              </Button>
            </>
          )}
          {archived.length > 0 && (
            <ArchivedCard
              unit="tabungan"
              resetKey={sheet?.key ?? 0}
              onRestore={(id) => run(() => setSavingsArchived(id, false))}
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
        <Card>
          <h2 className="font-display text-base font-semibold">{monthLabel(month)}</h2>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {["S", "S", "R", "K", "J", "S", "M"].map((day, i) => (
              <span key={i} aria-hidden="true" className="text-muted">
                {day}
              </span>
            ))}
            {Array.from({ length: blank }, (_, i) => (
              <span key={`kosong-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = `${month}-${String(i + 1).padStart(2, "0")}`;
              return (
                <span
                  key={date}
                  className={`flex h-8 items-center justify-center rounded-full tabular-nums ${marked.has(date) ? "bg-income font-semibold text-white" : date === today ? "border border-primary" : ""}`}
                >
                  {i + 1}
                  {marked.has(date) && <span className="sr-only"> ada setoran</span>}
                </span>
              );
            })}
          </div>
          <p className="text-xs text-muted">Hijau = ada setoran hari itu.</p>
        </Card>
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
