// Card grafik Analytics: SVG dan div biasa. Setiap angka juga tertulis, jadi grafiknya sendiri aria-hidden.
import { goalStatus, percent, type Goal } from "@/lib/goals";
import { Jar } from "../goals/jar";
import { formatRupiah } from "@/lib/format";
import { formatSigned, monthLabel } from "@/lib/transactions";
import { Card } from "../ui/card";
import styles from "./analytics.module.css";

export function Panel({ title, subtitle, chip, chipClass = "bg-lavender", note, className = "", children }: {
  title: string;
  subtitle?: string;
  chip?: string;
  chipClass?: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`min-w-0 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {chip && <span className={`rounded-full px-4 py-1 text-xs font-medium tabular-nums ${chipClass}`}>{chip}</span>}
      </div>
      <div className="flex flex-1 flex-col justify-center py-2">{children}</div>
      {note && <p className="border-t border-line/40 pt-2 text-xs text-muted">{note}</p>}
    </Card>
  );
}

export function Compare({ income, expense }: { income: number; expense: number }) {
  const max = Math.max(income, expense);
  return (
    <dl className="flex flex-col gap-4">
      {[
        { label: "Pemasukan", value: income, text: "text-income-strong", bar: "bg-income" },
        { label: "Pengeluaran", value: expense, text: "text-expense-strong", bar: "bg-expense" },
      ].map((item) => (
        <div key={item.label} className="flex flex-col gap-2">
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="text-sm font-semibold">{item.label}</dt>
            <dd className={`font-display text-base font-bold tabular-nums ${item.text}`}>{formatRupiah(item.value)}</dd>
          </div>
          <dd aria-hidden="true" className="batang h-7 overflow-hidden rounded-full border border-line/40 bg-bg p-1">
            <div className={`isi-tumbuh flex h-full items-center justify-end rounded-full px-2 text-xs font-semibold text-white ${item.bar}`} style={{ width: `${max ? (item.value / max) * 100 : 0}%` }}>
              {max > 0 && item.value / max >= 0.2 && `${((item.value / max) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}
            </div>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });

/** Garis arus kas bersih (pemasukan dikurangi pengeluaran) per bulan. */
export function Trend({ points }: { points: { month: string; net: number }[] }) {
  // Nol selalu ikut, supaya surplus dan minus kelihatan bedanya.
  const high = Math.max(0, ...points.map((p) => p.net));
  const low = Math.min(0, ...points.map((p) => p.net));
  const y = (value: number) => (high === low ? 100 : 36 + ((high - value) / (high - low)) * 130);
  const line = points.map((p, index) => `${index * 100 + 50},${y(p.net)}`).join(" ");
  const label = (net: number) => `${net > 0 ? "+" : ""}${compact.format(net)}`;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <svg aria-hidden="true" viewBox="0 0 600 180" className="w-full overflow-visible">
          {[36, 101, 166].map((grid) => (
            <line key={grid} x1="0" x2="600" y1={grid} y2={grid} strokeDasharray="4 6" className="stroke-line/40" />
          ))}
          <line x1="0" x2="600" y1={y(0)} y2={y(0)} strokeDasharray="6 6" className="stroke-line" />
          <polygon points={`50,${y(0)} ${line} 550,${y(0)}`} className="fill-lavender opacity-60" />
          <polyline points={line} fill="none" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" className="stroke-ink" />
          {points.map((p, index) => (
            <circle key={p.month} cx={index * 100 + 50} cy={y(p.net)} r="7" strokeWidth="4" className={`${styles.point} ${index === points.length - 1 ? "fill-income stroke-white" : "fill-white stroke-ink"}`}>
              <title>{`${monthLabel(p.month)}: ${formatSigned(p.net)}`}</title>
            </circle>
          ))}
        </svg>
        {/* Angka di atas titik: HTML, supaya ukurannya tidak ikut mengecil bersama SVG. */}
        {points.map((p, index) => (
          <span
            key={p.month}
            aria-hidden="true"
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-full pb-2 text-xs font-semibold whitespace-nowrap tabular-nums ${p.net < 0 ? "text-expense-strong" : index === points.length - 1 ? "text-income-strong" : "text-muted"}`}
            style={{ left: `${((index * 100 + 50) / 600) * 100}%`, top: `${(y(p.net) / 180) * 100}%` }}
          >
            {label(p.net)}
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-6 text-center text-xs">
        {points.map((p, index) => (
          <li key={p.month} className={index === points.length - 1 ? "font-semibold" : "text-muted"}>
            <span aria-hidden="true">{shortMonth.format(new Date(`${p.month}-01T00:00:00Z`))}</span>
            <span className="sr-only">{`${monthLabel(p.month)}: ${formatSigned(p.net)}`}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GoalJars({ goals, today }: { goals: Goal[]; today: string }) {
  if (!goals.length) return <p className="text-center text-sm text-muted">Belum ada goal aktif.</p>;
  return (
    <ul className="grid grid-cols-2 gap-4">
      {goals.map((goal) => (
        <li key={goal.id} className="flex min-w-0 flex-col items-center gap-1 text-center">
          <Jar value={percent(goal)} status={goalStatus(goal, today) === "Tercapai" ? "Tercapai" : undefined} />
          <span className="sr-only">{percent(goal)} persen.</span>
          <span className="max-w-full truncate text-sm font-semibold">{goal.name}</span>
          <span className="max-w-full text-xs text-muted tabular-nums wrap-anywhere">
            {formatRupiah(goal.total)} / {formatRupiah(goal.target)}
          </span>
        </li>
      ))}
    </ul>
  );
}
