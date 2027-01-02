"use client";

import { useState } from "react";
import type { Slice } from "@/lib/analytics";
import { formatRupiah } from "@/lib/format";
import styles from "./analytics.module.css";

// Urutannya sama di donat dan legend.
const COLORS = [
  ["stroke-ink", "bg-ink"],
  ["stroke-primary", "bg-primary"],
  ["stroke-control", "bg-control"],
  ["stroke-line", "bg-line"],
  ["stroke-blue", "bg-blue"],
];
const decimal = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });

/** Donat pengeluaran. Sorot atau ketuk segmen (atau legendanya): angkanya pindah ke tengah. */
export function Donut({ slices, total }: { slices: Slice[]; total: number }) {
  const [active, setActive] = useState<number | null>(null);
  if (!slices.length) return <p className="text-center text-sm text-muted">Belum ada pengeluaran bulan ini.</p>;
  const shown = active === null ? undefined : slices[active];
  const hover = (index: number) => ({
    onPointerEnter: () => setActive(index),
    onPointerLeave: () => setActive(null),
    onClick: () => setActive(index),
  });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative size-44 shrink-0">
        {/* r = 15,915 supaya kelilingnya 100, jadi dasharray langsung persen. */}
        <svg aria-hidden="true" viewBox="-1 -1 38 38" className="size-full -rotate-90">
          {slices.map((slice, index) => (
            <circle
              key={slice.name + index}
              cx="18"
              cy="18"
              r="15.915"
              fill="none"
              strokeWidth={active === index ? 5.5 : 4.5}
              opacity={active === null || active === index ? 1 : 0.4}
              pointerEvents="stroke"
              className={`cincin ${styles.seg} ${COLORS[index][0]}`}
              strokeDasharray={`${Math.max(0.5, slice.percent - (slices.length > 1 ? 0.6 : 0))} 100`}
              strokeDashoffset={-slices.slice(0, index).reduce((sum, item) => sum + item.percent, 0)}
              {...hover(index)}
            />
          ))}
        </svg>
        <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="max-w-full truncate text-xs text-muted">{shown ? `${shown.name} • ${decimal(shown.percent)}%` : "Total"}</span>
          <span className="font-display text-sm font-bold tabular-nums">{formatRupiah(shown ? shown.amount : total)}</span>
        </p>
      </div>
      <ul className="flex w-full min-w-0 flex-col gap-1 text-sm">
        {slices.map((slice, index) => (
          <li key={slice.name + index} className={`flex items-center gap-2 rounded-tile px-2 py-1 ${active === index ? "bg-lavender/60" : ""}`} {...hover(index)}>
            <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${COLORS[index][1]}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{slice.name}</span>
              <span className="block text-xs text-muted tabular-nums">{decimal(slice.percent)}%</span>
            </span>
            <span className="font-semibold tabular-nums">{formatRupiah(slice.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
