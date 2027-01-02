"use client";

import { startTransition, useRef, useState, useSyncExternalStore } from "react";
import type { Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { freeBalance, goalStatus, percent, type Goal, type GoalEntry } from "@/lib/goals";
import { setGoalArchived } from "@/lib/goals-actions";
import type { Savings } from "@/lib/savings";
import { dateString, longDate } from "@/lib/transactions";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { HeaderFigure } from "../header-total";
import { useFocusNext } from "../list-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";
import { GoalDetail } from "./goal-detail";
import { EntrySheet, GoalSheet } from "./goal-sheets";
import { Jar, STATUS_STYLE } from "./jar";

const noSubscribe = () => () => {};
/** "55,2" */
const decimal = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });

type Props = {
  goals: Goal[];
  entries: GoalEntry[];
  /** Total saldo semua akun aktif. */
  total: number;
  /** Yang sudah ditabung di halaman Jadwal; tidak bisa dipakai goal lagi. */
  saved: number;
  accounts: Account[];
  savings: Savings[];
  serverToday: string;
};

type Sheet = { key: number; open: boolean; id: string | null; mode: "goal" | "entry" | "edit" };

/** Isi halaman Goals (DESIGN.md 15). */
export function Goals({ goals, entries, total, saved: locked, accounts, savings, serverToday }: Props) {
  const today = useSyncExternalStore(noSubscribe, () => dateString(new Date()), () => serverToday);
  const [sheet, setSheet] = useState<Sheet>();
  const [status, setStatus] = useState("");
  const saved = useRef<{ message: string; id: string }>(undefined);
  const focusNextRef = useFocusNext();

  const active = goals.filter((goal) => !goal.archived_at);
  const archived = goals.filter((goal) => goal.archived_at);
  const free = freeBalance(total - locked, goals);
  const allocated = active.reduce((sum, goal) => sum + goal.total, 0);
  // Tabungan yang tidak disambung ke goal mana pun.
  const other = total - free - allocated;
  const share = total > 0 ? Math.min(100, Math.max(0, (allocated / total) * 100)) : 0;
  const current = goals.find((goal) => goal.id === sheet?.id) ?? null;
  // 1024 ke atas: detail goal tampil sebagai halaman, seperti desain desktop.
  const [viewing, setViewing] = useState<string>();
  const viewed = active.find((goal) => goal.id === viewing);
  const linkedTo = (goal: Goal | null | undefined) => savings.find((item) => item.id === goal?.savings_id && !item.archived_at);
  const taken = active.filter((goal) => goal.id !== sheet?.id).flatMap((goal) => (goal.savings_id ? [goal.savings_id] : []));
  const show = (id: string) => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return openSheet(id);
    setViewing(id);
    window.scrollTo(0, 0);
    focusNextRef.current = ["kembali-goals"];
  };

  function openSheet(id: string | null, mode: Sheet["mode"] = "goal") {
    setStatus("");
    setSheet((previous) => ({ key: (previous?.key ?? 0) + 1, open: true, id, mode }));
  }
  const closeSheet = () => setSheet((previous) => previous && { ...previous, open: false });
  const onSaved = (message: string, id: string) => {
    saved.current = { message, id };
    startTransition(closeSheet);
  };
  const onClosed = () => {
    const result = saved.current;
    if (!result) return;
    saved.current = undefined;
    setStatus(result.message);
    focusNextRef.current = [`goal-${result.id}`, "buat-goal"];
  };

  async function restore(id: string) {
    const error = await run(() => setGoalArchived(id, false), {
      kurang: "Belum bisa dipulihkan, Tabungan Bebas-nya nggak cukup.",
      lebih: "Belum bisa dipulihkan, saldo akun tujuannya udah nggak cukup. Catat pemasukan dulu, lalu coba lagi.",
      terpakai: "Belum bisa dipulihkan, tabungannya udah disambung ke goal lain.",
    });
    if (error) return error;
    focusNextRef.current = [`goal-${id}`];
    setStatus("Goal dipulihkan");
  }

  return (
    <>
      <HeaderFigure text={formatRupiah(allocated)} />

      {viewed && (
        <div className="hidden lg:block">
          <GoalDetail
            goal={viewed}
            entries={entries.filter((entry) => entry.goal_id === viewed.id)}
            accounts={accounts}
            savingsName={linkedTo(viewed)?.name}
            today={today}
            onBack={() => {
              setViewing(undefined);
              focusNextRef.current = [`goal-${viewed.id}`];
            }}
            onContribute={() => openSheet(viewed.id, "entry")}
            onEdit={() => openSheet(viewed.id, "edit")}
          />
        </div>
      )}

      {/* Daftar: disembunyikan di desktop selagi detail terbuka. */}
      <div className={`flex flex-col gap-4 ${viewed ? "lg:hidden" : ""}`}>
      {/* 1024 ke atas: banner gradasi seperti daftar_goals. */}
      <Card className="latar-hero">
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="flex w-fit items-center gap-2 text-sm text-muted lg:rounded-full lg:bg-ink/30 lg:px-4 lg:py-1 lg:text-white">
                <Icon name="flag" size={16} />
                Total saldo • {active.length} goal aktif
              </p>
              <p className="font-display text-xl font-bold tabular-nums wrap-anywhere lg:text-2xl">{formatRupiah(total)}</p>
            </div>
            <p className="text-xs text-muted lg:rounded-full lg:bg-ink/30 lg:px-4 lg:py-1 lg:text-white">
              {free < 0
                ? "Yang disisihkan sudah lebih besar dari saldo. Batalkan sebagian kontribusi, atau catat pemasukan."
                : "Goal itu bagian dari saldo kamu, bukan uang tambahan ya."}
            </p>
          </div>
          <div aria-hidden="true" className="batang flex h-5 gap-1 overflow-hidden rounded-full bg-ink/10 p-1 lg:bg-ink/30">
            {share > 0 && <div className="isi-tumbuh h-full rounded-full bg-primary lg:bg-white" style={{ width: `${share}%` }} />}
            {share < 100 && <div className="h-full min-w-0 flex-1 rounded-full bg-blue" />}
          </div>
          <dl className="grid gap-2 text-sm lg:grid-cols-2">
            {(
              [
                ["Dialokasikan", allocated, share, "bg-primary lg:bg-white"],
                ["Tabungan Bebas", free, total > 0 ? (free / total) * 100 : 0, "bg-blue"],
                ...(other > 0 ? ([["Tabungan lain", other, total > 0 ? (other / total) * 100 : 0, "bg-line"]] as const) : []),
              ] as const
            ).map(([label, value, part, dot]) => (
              <div key={label} className="flex items-center gap-2 rounded-full bg-bg px-4 py-2 lg:bg-ink/30">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${dot}`} />
                <dt className="min-w-0 flex-1 truncate font-semibold">{label}</dt>
                <dd className={`font-semibold tabular-nums ${value < 0 ? "text-expense-strong lg:text-white" : ""}`}>{formatRupiah(value)}</dd>
                <dd className="text-xs text-muted tabular-nums lg:text-white">{decimal(part)}%</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>

      {active.length === 0 ? (
        <Card padding="p-8" className="items-center text-center">
          <span aria-hidden="true" className="flex w-32 flex-col items-center">
            <span className="h-2 w-1/2 rounded-t-full bg-line" />
            <span className="flex h-36 w-full flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-line bg-bg text-muted">
              <Icon name="savings" size={32} />
              <span className="text-xs">0%</span>
            </span>
          </span>
          <h2 className="font-display text-base font-semibold">Belum ada goal</h2>
          <p className="max-w-70 text-sm text-muted">Sisihkan sebagian saldo buat target tertentu. Saldo akun nggak berubah.</p>
          <Button id="buat-goal" icon="add" onClick={() => openSheet(null)}>
            Buat goal pertama
          </Button>
        </Card>
      ) : (
        <>
          <Button id="buat-goal" icon="add" className="self-start lg:order-first lg:self-end" onClick={() => openSheet(null)}>
            Buat goal
          </Button>
          <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
            {active.map((goal) => {
              const state = goalStatus(goal, today);
              const value = percent(goal);
              return (
                <li key={goal.id} className="flex">
                  <Card id={`goal-${goal.id}`} onClick={() => show(goal.id)} className="w-full scroll-mb-24">
                    <span className="flex gap-4">
                      <Jar value={value} status={state} className="w-20 self-stretch lg:w-36" body="min-h-32 lg:min-h-48" />
                      <span className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="flex flex-col items-start gap-1 lg:flex-row lg:justify-between">
                          <span className="max-w-full min-w-0">
                            <span className="block truncate font-display text-base font-semibold">{goal.name}</span>
                            <span className={`block text-xs ${state === "Lewat target" ? "text-warning-strong" : "text-muted"}`}>Target {longDate(goal.target_date)}</span>
                          </span>
                          <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${STATUS_STYLE[state]}`}>{state}</span>
                        </span>
                        <span className="sr-only">{value} persen.</span>
                        <span className="my-auto block lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-2">
                          <span className="block text-xs text-muted lg:w-full">Terkumpul</span>
                          <span className="font-display text-xl font-bold tabular-nums wrap-anywhere">{formatRupiah(goal.total)}</span>
                          <span className="block text-xs text-muted tabular-nums lg:text-sm">dari {formatRupiah(goal.target)}</span>
                        </span>
                        <span className="flex flex-wrap justify-between gap-x-2 rounded-tile border border-line/40 bg-bg px-2 py-2 text-xs">
                          <span className="text-muted">Sisa target</span>
                          <span className={`font-semibold tabular-nums ${state === "Tercapai" ? "text-income-strong" : ""}`}>
                            {formatRupiah(Math.max(0, goal.target - goal.total))}
                            {state === "Tercapai" && " • Selesai"}
                          </span>
                        </span>
                      </span>
                    </span>
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {archived.length > 0 && (
        <ArchivedCard
          unit="goal"
          resetKey={sheet?.key ?? 0}
          onRestore={restore}
          items={archived.map((goal) => ({
            id: goal.id,
            icon: "flag",
            tone: "line",
            title: goal.name,
            description: `${formatRupiah(goal.total)} dari ${formatRupiah(goal.target)}`,
            restoreLabel: `Pulihkan ${goal.name}`,
          }))}
        />
      )}

      </div>

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet &&
        (sheet.mode === "entry" && current ? (
          <EntrySheet key={sheet.key} goal={current} free={free} accounts={accounts} savings={linkedTo(current)} open={sheet.open} onClose={closeSheet} onClosed={onClosed} onSaved={onSaved} />
        ) : (
          <GoalSheet
            key={sheet.key}
            goal={current}
            editOnly={sheet.mode === "edit"}
            entries={entries}
            free={free}
            accounts={accounts}
            savings={savings}
            taken={taken}
            open={sheet.open}
            onClose={closeSheet}
            onClosed={onClosed}
            onSaved={onSaved}
            onContribute={() => current && openSheet(current.id, "entry")}
          />
        ))}
    </>
  );
}
