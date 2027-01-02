"use client";

import { formatRupiah } from "@/lib/format";
import { goalStatus, monthlyNeed, percent, type Goal, type GoalEntry } from "@/lib/goals";
import { longDate } from "@/lib/transactions";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";
import { EntryList } from "./entry-list";

type Props = {
  goal: Goal;
  /** Kontribusi goal ini saja. */
  entries: GoalEntry[];
  today: string;
  onBack: () => void;
  onContribute: () => void;
  onEdit: () => void;
};

/** Halaman detail goal di 1024 ke atas (acuan detail_goal). Di HP isinya ada di bottom sheet. */
export function GoalDetail({ goal, entries, today, onBack, onContribute, onEdit }: Props) {
  const status = goalStatus(goal, today);
  const value = percent(goal);
  const need = monthlyNeed(goal, today);
  const left = Math.max(0, goal.target - goal.total);
  const average = entries.length ? Math.round(entries.reduce((sum, entry) => sum + entry.amount, 0) / entries.length) : 0;
  const box = "rounded-tile border border-line/40 bg-bg p-2";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <Button variant="tertiary" icon="arrow_back" className="-ml-4" onClick={onBack} id="kembali-goals">
            Kembali ke daftar goals
          </Button>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <span className="truncate">{goal.name}</span>
            <span className="shrink-0 rounded-full bg-blue px-4 py-1 font-sans text-xs font-medium">{status}</span>
          </h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button icon="add" onClick={onContribute}>
            Tambah kontribusi
          </Button>
          <Button variant="secondary" onClick={onEdit}>
            Edit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="latar-header relative col-span-2 flex gap-4 overflow-hidden rounded-card p-6 text-white">
          <span aria-hidden="true" className="toples flex w-28 shrink-0 flex-col items-center">
            <span className="h-2 w-1/2 rounded-full bg-white/60" />
            <span className="relative flex min-h-48 w-full flex-1 items-end rounded-card border-2 border-white/40 p-1">
              <span className="isi-naik w-full rounded-tile bg-white" style={{ height: `${value}%` }} />
              <span className="absolute inset-x-0 top-2 text-center">
                <span className="rounded-full bg-ink px-2 py-1 text-xs font-bold tabular-nums">{value}%</span>
              </span>
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <div className="rounded-tile bg-ink/30 p-4">
              <p className="text-xs font-medium">Terkumpul</p>
              <p className="font-display text-2xl font-bold tabular-nums wrap-anywhere">{formatRupiah(goal.total)}</p>
              <p className="text-xs">dari target {formatRupiah(goal.target)}</p>
            </div>
            <p className="flex flex-wrap justify-between gap-2 rounded-full bg-ink/30 px-4 py-2 text-xs">
              <span>Sisa target</span>
              <span className="font-semibold tabular-nums">{formatRupiah(left)}</span>
            </p>
          </div>
        </div>

        <Card padding="p-6" className="col-span-3">
          <h3 className="font-display text-base font-semibold">Rincian goal</h3>
          <dl className="grid grid-cols-3 gap-2">
            {(
              [
                ["Target nominal", formatRupiah(goal.target)],
                ["Tanggal mulai", longDate(goal.start_date)],
                ["Tanggal target", longDate(goal.target_date)],
              ] as const
            ).map(([label, text]) => (
              <div key={label} className={box}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-sm font-semibold tabular-nums">{text}</dd>
              </div>
            ))}
          </dl>
          <div className={`${box} flex items-center justify-between gap-2`}>
            <div>
              <p className="text-xs text-muted">Rata-rata kontribusi</p>
              <p className="text-sm font-semibold tabular-nums">{formatRupiah(average)}</p>
            </div>
            <span className="rounded-full bg-lavender px-4 py-1 text-xs font-medium">{entries.length}x nabung</span>
          </div>
          <div className={`${box} flex flex-col gap-2`}>
            <p className="flex justify-between gap-2 text-xs">
              <span className="font-semibold">Jalur menuju target</span>
              <span className="text-muted">
                {left === 0
                  ? "Sudah tercapai"
                  : today > goal.target_date
                    ? "Sudah lewat tanggal target"
                    : `${need.months} bulan tersisa • ${formatRupiah(need.amount)} / bulan`}
              </span>
            </p>
            <div aria-hidden="true" className="batang h-2 overflow-hidden rounded-full bg-lavender">
              <div className="isi-tumbuh h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
            </div>
          </div>
        </Card>
      </div>

      <Card padding="p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold">
          <Icon name="event_repeat" />
          Riwayat kontribusi
        </h3>
        <EntryList entries={entries} className="grid grid-cols-2 gap-x-4" />
      </Card>
    </div>
  );
}
