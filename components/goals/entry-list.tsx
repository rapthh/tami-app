"use client";

import { useState } from "react";
import type { Account } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import type { GoalEntry } from "@/lib/goals";
import { cancelGoalEntry } from "@/lib/goals-actions";
import { cancelDeposit } from "@/lib/savings-actions";
import { longDate, monthLabel, monthOf } from "@/lib/transactions";
import { run } from "../form-sheet";
import { Button } from "../ui/button";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";

/** Riwayat kontribusi. Batalkan ditekan dua kali ("Yakin?") supaya tidak terpencet. */
export function EntryList({
  entries,
  accounts,
  tiles,
}: {
  entries: GoalEntry[];
  accounts: Account[];
  /** Kotak dua kolom di halaman detail desktop. */
  tiles?: boolean;
}) {
  const [cancelling, setCancelling] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const [error, setError] = useState<string>();

  async function cancel(entry: GoalEntry) {
    if (cancelling) return;
    if (confirming !== entry.id) return setConfirming(entry.id);
    setError(undefined);
    setCancelling(entry.id);
    const action = entry.deposit ? cancelDeposit : cancelGoalEntry;
    const failed = await run(() => action(entry.id), { inactive: "Goal ini udah diarsipkan." }, rejection("arsip"));
    setCancelling(undefined);
    setConfirming(undefined);
    setError(failed);
  }

  const nameOf = (id: string) => accounts.find((account) => account.id === id)?.name ?? "?";
  const route = ({ from_account_id: from, to_account_id: to }: GoalEntry) =>
    from && to ? (from === to ? `ditandai di ${nameOf(to)}` : `${nameOf(from)} ke ${nameOf(to)}`) : "";

  if (entries.length === 0) return <p className="text-sm text-muted">Belum ada yang disisihkan.</p>;
  return (
    <>
      {error && <FormAlert>{error}</FormAlert>}
      <ul className={tiles ? "grid grid-cols-2 gap-2" : "flex flex-col divide-y divide-lavender"}>
        {entries.map((entry) => {
          const first = entry.note === "Alokasi awal";
          const amount = formatRupiah(entry.amount);
          return (
            <li key={entry.id} className={`flex items-center gap-2 py-2 ${tiles ? "rounded-tile border border-line/40 bg-bg px-2" : ""}`}>
              {tiles && (
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${first ? "bg-blue" : "bg-lavender"}`}>
                  <Icon name={first ? "flag" : "savings"} size={16} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${tiles ? "truncate" : "tabular-nums"}`}>
                  {tiles ? entry.note || `Kontribusi ${monthLabel(monthOf(entry.date))}` : amount}
                </p>
                <p className="truncate text-xs text-muted">
                  {[longDate(entry.date), route(entry), tiles ? "" : entry.note].filter(Boolean).join(tiles ? " • " : ", ")}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                {tiles && <span className="text-sm font-semibold text-income-strong tabular-nums">+{amount}</span>}
                <Button
                  variant="tertiary"
                  className="shrink-0"
                  aria-label={`Batalkan kontribusi ${amount}, ${longDate(entry.date)}`}
                  loading={cancelling === entry.id}
                  onClick={() => cancel(entry)}
                >
                  {confirming === entry.id ? "Yakin?" : "Batalkan"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
