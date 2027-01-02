"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/format";
import type { GoalEntry } from "@/lib/goals";
import { cancelGoalEntry } from "@/lib/goals-actions";
import { longDate } from "@/lib/transactions";
import { run } from "../form-sheet";
import { Button } from "../ui/button";
import { FormAlert } from "../ui/form-alert";

/** Riwayat kontribusi. Batalkan ditekan dua kali ("Yakin?") supaya tidak terpencet. */
export function EntryList({ entries, className = "flex flex-col divide-y divide-lavender" }: { entries: GoalEntry[]; className?: string }) {
  const [cancelling, setCancelling] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const [error, setError] = useState<string>();

  async function cancel(entry: GoalEntry) {
    if (cancelling) return;
    if (confirming !== entry.id) return setConfirming(entry.id);
    setError(undefined);
    setCancelling(entry.id);
    const failed = await run(() => cancelGoalEntry(entry.id), { inactive: "Goal ini udah diarsipkan." });
    setCancelling(undefined);
    setConfirming(undefined);
    setError(failed);
  }

  if (entries.length === 0) return <p className="text-sm text-muted">Belum ada yang disisihkan.</p>;
  return (
    <>
      {error && <FormAlert>{error}</FormAlert>}
      <ul className={className}>
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold tabular-nums">{formatRupiah(entry.amount)}</p>
              <p className="truncate text-xs text-muted">
                {longDate(entry.date)}
                {entry.note && `, ${entry.note}`}
              </p>
            </div>
            <Button
              variant="tertiary"
              className="shrink-0"
              aria-label={`Batalkan kontribusi ${formatRupiah(entry.amount)}, ${longDate(entry.date)}`}
              loading={cancelling === entry.id}
              onClick={() => cancel(entry)}
            >
              {confirming === entry.id ? "Yakin?" : "Batalkan"}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
