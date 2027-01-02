"use client";

import type { Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { goalStatus, monthlyNeed, percent, type Goal, type GoalEntry } from "@/lib/goals";
import { longDate } from "@/lib/transactions";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";
import { EntryList } from "./entry-list";
import { Jar, STATUS_STYLE } from "./jar";

type Props = {
  goal: Goal;
  /** Kontribusi goal ini saja. */
  entries: GoalEntry[];
  accounts: Account[];
  /** Nama tabungan yang disambung. */
  savingsName?: string;
  today: string;
  onBack: () => void;
  onContribute: () => void;
  onEdit: () => void;
};

/** Halaman detail goal di 1024 ke atas (acuan detail_goal). Di HP isinya ada di bottom sheet. */
export function GoalDetail({ goal, entries, accounts, savingsName, today, onBack, onContribute, onEdit }: Props) {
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
            <span className={`flex shrink-0 items-center gap-1 rounded-full px-4 py-1 font-sans text-xs font-medium ${STATUS_STYLE[status]}`}>
              {(status === "Tercapai" || status === "Sesuai rencana") && <Icon name="check_circle" size={16} />}
              {status}
            </span>
          </h2>
          {savingsName && <p className="text-sm text-muted">Tersambung ke tabungan {savingsName}</p>}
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
        <div className="latar-header col-span-2 flex flex-col gap-4 rounded-card p-4 text-white">
          <p className="flex items-center justify-between gap-2 text-xs font-medium">
            <span className="flex items-center gap-2 rounded-full bg-ink/30 px-4 py-1">
              <Icon name="savings" size={16} />
              Progres goal
            </span>
            <span className="rounded-full bg-ink/30 px-4 py-1 tabular-nums">{value}% tercapai</span>
          </p>
          <div className="flex flex-1 gap-4">
            <Jar value={value} status={status} onDark className="w-28" body="min-h-48" />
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
        </div>

        <Card padding="p-6" className="col-span-3">
          <div className="flex items-center gap-2">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender">
              <Icon name="flag" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-semibold">Rincian goal</h3>
              <p className="text-xs text-muted">Informasi target dan periode</p>
            </div>
            <span className="shrink-0 rounded-full bg-blue px-4 py-1 text-xs font-medium tabular-nums">{entries.length} kontribusi</span>
          </div>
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
          <div className="flex items-center justify-between gap-2 rounded-tile bg-blue/60 p-2">
            <div>
              <p className="text-xs text-muted">Rata-rata kontribusi</p>
              <p className="text-sm font-semibold tabular-nums">{formatRupiah(average)}</p>
            </div>
            <span className="rounded-full bg-white px-4 py-1 text-xs font-medium">{entries.length}x nabung</span>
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
        <div className="flex items-center gap-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue">
            <Icon name="event_repeat" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold">Riwayat kontribusi</h3>
            <p className="text-xs text-muted tabular-nums">Total terkumpul {formatRupiah(goal.total)}</p>
          </div>
        </div>
        <EntryList entries={entries} accounts={accounts} tiles />
      </Card>
    </div>
  );
}
