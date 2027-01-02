// Bagian Beranda yang hanya tampil di 1024 ke atas (DESIGN.md 16, acuan beranda_desktop).
import Link from "next/link";
import { groupByKind, sumBalance, type Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { percent, type Goal } from "@/lib/goals";
import { amountText, AMOUNT_COLOR, formatSigned, longDate, monthLabel, rowText, shiftMonth, shortDate, type Category, type Transaction } from "@/lib/transactions";
import { CatatButton } from "../header-total";
import { ButtonLink } from "../ui/button";
import { Icon } from "../ui/icon";

const CARD = "angkat rounded-card border border-line/40 bg-surface p-4 shadow-card";
const LINK = "rounded-full px-2 py-1 text-xs font-semibold text-muted hover:bg-lavender hover:text-ink";

/** Persen pemasukan bulan ini yang sudah keluar; null = belum ada pemasukan. */
const used = (income: number, expense: number) => (income > 0 ? Math.round((expense / income) * 100) : null);

export function Hero({ total, income, expense, spaceName }: { total: number; income: number; expense: number; spaceName?: string }) {
  const spent = used(income, expense);
  const left = spent === null ? null : Math.max(0, 100 - spent);
  const chip = "flex items-center gap-1 rounded-full bg-white px-4 py-1 text-xs font-medium whitespace-nowrap text-ink tabular-nums";
  return (
    <div className="latar-header on-header angkat relative hidden items-center gap-4 overflow-hidden rounded-card p-6 text-white lg:col-span-8 lg:flex">
      <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-8 size-56 rounded-full bg-white/10" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 size-48 rounded-full bg-white/10" />
      <div className="relative flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="max-w-full truncate text-sm font-medium">Total saldo {spaceName ?? "aktif"}</p>
        <p className="font-display text-2xl font-bold tabular-nums wrap-anywhere">{formatRupiah(total)}</p>
        <p className="rounded-full bg-ink/40 px-4 py-1 text-xs font-medium">
          {spent === null ? "Belum ada pemasukan bulan ini" : `${spent}% pemasukan bulan ini terpakai`}
        </p>
        <div className="flex flex-wrap gap-2">
          <span className={chip}>
            <span className="flex text-income">
              <Icon name="arrow_downward" size={16} />
            </span>
            Masuk {formatSigned(income)}
          </span>
          <span className={chip}>
            <span className="flex text-expense">
              <Icon name="arrow_upward" size={16} />
            </span>
            Keluar {formatSigned(-expense)}
          </span>
        </div>
        <CatatButton />
      </div>
      {left !== null && (
        <div className="relative size-36 shrink-0">
          <svg aria-hidden="true" viewBox="0 0 144 144" className="absolute inset-0 -rotate-90">
            <circle cx="72" cy="72" r="62" fill="none" strokeWidth="12" className="stroke-blue/40" />
            <circle cx="72" cy="72" r="62" fill="none" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray={`${left} 100`} className="cincin stroke-white" />
          </svg>
          <p className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-ink/40">
            <span className="text-base font-bold tabular-nums">{left}%</span>
            <span className="text-xs">Tersisa</span>
          </p>
        </div>
      )}
    </div>
  );
}

export function WalletPanel({ accounts, canAdd }: { accounts: Account[]; canAdd: boolean }) {
  return (
    <div className={`${CARD} hidden flex-col gap-2 lg:col-span-4 lg:flex`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold">My Wallet</h2>
          <p className="text-xs text-muted">{accounts.length} akun aktif</p>
        </div>
        <Link href="/lainnya/wallet" className={LINK}>
          {canAdd ? "Kelola" : "Lihat"}
        </Link>
      </div>
      {accounts.length === 0 && <p className="text-sm text-muted">Belum ada akun di space ini.</p>}
      {groupByKind(accounts).map((group) => (
        <div key={group.value} className={`flex items-center gap-2 rounded-tile p-2 transition-[rotate] duration-200 ease-out -rotate-1 even:rotate-1 hover:rotate-0 ${group.card} ${group.value === "cash" ? "border border-line" : ""}`}>
          <Icon name={group.icon} size={16} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{group.label}</span>
            <span className="block truncate text-xs text-muted">{group.accounts.map((account) => account.name).join(" • ")}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold tabular-nums">{formatRupiah(sumBalance(group.accounts))}</span>
        </div>
      ))}
    </div>
  );
}

export function InOut({ income, expense, month }: { income: number; expense: number; month: string }) {
  const spent = used(income, expense);
  const circle = "flex size-8 shrink-0 items-center justify-center rounded-full bg-white";
  return (
    <div className="hidden flex-col gap-4 lg:col-span-4 lg:flex">
      <Link href="/transaksi?jenis=income" className="angkat flex flex-1 flex-col gap-2 rounded-card bg-lavender p-4 hover:bg-blue">
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-display text-base font-semibold">
            <span className={`${circle} text-income-strong`}>
              <Icon name="arrow_downward" size={16} />
            </span>
            Pemasukan
          </span>
          <span className="rounded-full bg-white px-2 py-1 text-xs font-medium">{longDate(`${month}-01`).slice(2)}</span>
        </span>
        <span className="font-display text-lg font-bold tabular-nums text-income-strong">+{formatRupiah(income)}</span>
      </Link>
      <Link href="/transaksi?jenis=expense" className="angkat flex items-center gap-2 rounded-card bg-blue p-4 hover:bg-lavender">
        <span className={`${circle} text-expense-strong`}>
          <Icon name="arrow_upward" size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Pengeluaran</span>
          {spent !== null && <span className="block text-xs text-muted">{spent}% terpakai</span>}
        </span>
        <span className="rounded-full bg-white px-2 py-1 text-sm font-semibold tabular-nums whitespace-nowrap text-expense-strong">
          {formatSigned(-expense)}
        </span>
      </Link>
    </div>
  );
}

/** `goals` hanya yang aktif. */
export function GoalsPanel({ goals }: { goals: Goal[] }) {
  return (
    <div className={`${CARD} hidden flex-col gap-2 lg:col-span-8 lg:flex`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold">Goals</h2>
          <p className="text-xs text-muted">Goal itu bagian dari saldo kamu, bukan uang tambahan ya.</p>
        </div>
        <Link href="/goals" className="rounded-full bg-lavender px-4 py-1 text-xs font-semibold hover:bg-blue">
          Semua
        </Link>
      </div>
      {goals.length === 0 ? (
        <p className="text-sm text-muted">Belum ada goal. Bikin lewat Semua.</p>
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-2">
          {goals.slice(0, 2).map((goal, i) => (
            <Link key={goal.id} href="/goals" className="flex flex-col gap-2 rounded-tile bg-bg p-2 hover:bg-lavender">
              <span className="truncate text-sm font-semibold">{goal.name}</span>
              <span className="flex items-center gap-2">
                <span className={`toples relative flex h-16 w-10 shrink-0 items-end overflow-hidden rounded-full border border-line ${i ? "bg-blue" : "bg-lavender"}`}>
                  <span className="isi-naik w-full bg-primary" style={{ height: `${percent(goal)}%` }} />
                  <span className="absolute inset-x-0 bottom-1 text-center">
                    <span className="rounded-full bg-ink px-1 text-xs font-semibold text-white">{percent(goal)}%</span>
                  </span>
                </span>
                <span className="min-w-0 text-xs text-muted">
                  <span className="block text-sm font-semibold tabular-nums text-ink">{formatRupiah(goal.total)}</span>
                  <span className="block">dari {formatRupiah(goal.target)}</span>
                  <span className="block">{longDate(goal.target_date)}</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

type AsideProps = {
  today: string;
  /** Transaksi bulan berjalan yang aktif. */
  rows: Transaction[];
  accounts: Account[];
  categories: Category[];
};

/** Kalender bulan ini; titik = ada transaksi di hari itu. */
export function Calendar({ today, rows }: { today: string; rows: Transaction[] }) {
  const month = today.slice(0, 7);
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  // Senin di kolom pertama; sisanya ekor bulan lalu.
  const blank = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const before = new Date(Date.UTC(year, number - 1, 0)).getUTCDate();
  const dot = (date: string) => {
    const kinds = rows.filter((row) => row.date === date).map((row) => row.kind);
    if (!kinds.length) return null;
    return kinds.includes("expense") ? "bg-expense" : kinds.includes("income") ? "bg-income" : "bg-primary";
  };

  return (
    <div className={`${CARD} flex flex-col gap-2`}>
      <h2 className="font-display text-base font-semibold">{monthLabel(month)}</h2>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["S", "S", "R", "K", "J", "S", "M"].map((day, i) => (
          <span key={i} aria-hidden="true" className="text-muted">
            {day}
          </span>
        ))}
        {Array.from({ length: blank }, (_, i) => (
          <span key={`${shiftMonth(month, -1)}-${i}`} aria-hidden="true" className="flex h-8 items-center justify-center text-muted tabular-nums opacity-60">
            {before - blank + i + 1}
          </span>
        ))}
        {Array.from({ length }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const color = dot(date);
          return (
            <span key={date} className={`flex h-8 flex-col items-center justify-center rounded-full tabular-nums ${date === today ? "bg-primary font-semibold text-white" : ""}`}>
              {i + 1}
              {color && date !== today && <span className={`size-1 rounded-full ${color}`} />}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Kalender dan linimasa hari ini. */
export function Aside({ today, rows, accounts, categories }: AsideProps) {
  const todays = rows.filter((row) => row.date === today).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const time = (at: string) => new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(at));

  return (
    <aside className="hidden flex-col gap-4 xl:flex">
      <Calendar today={today} rows={rows} />
      <div className="flex flex-col gap-2 rounded-card bg-lavender p-4">
        <div>
          <h2 className="font-display text-base font-semibold">Linimasa {shortDate(today)}</h2>
          <p className="text-xs text-muted">Aktivitas hari ini</p>
        </div>
        {todays.length === 0 && (
          <div className="rounded-tile bg-white p-2">
            <p className="text-sm font-semibold">Belum ada aktivitas</p>
            <p className="text-xs text-muted">Transaksi yang kamu catat hari ini muncul di sini.</p>
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {todays.map((row) => {
            const text = rowText(row, accounts, categories);
            return (
              <li key={row.id} className="flex gap-2 rounded-tile bg-white p-2">
                <span className="text-xs text-muted tabular-nums">{time(row.created_at)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{text.title}</span>
                  <span className={`block truncate text-xs tabular-nums ${AMOUNT_COLOR[row.kind]}`}>
                    {amountText(row)} • {text.account}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

const STEPS = [
  { title: "Tambah akun", text: "Masukin Bank/Debit, E-wallet, Tunai, atau Custom beserta saldo awalnya.", icon: "account_balance_wallet", tone: "bg-lavender" },
  { title: "Catat transaksi", text: "Sekali catat, saldo dompet dan ringkasan bulan ini ikut berubah.", icon: "receipt_long", tone: "bg-blue" },
  { title: "Atur goals", text: "Bikin target dan jadwal nabung biar progresnya kepantau.", icon: "flag", tone: "bg-surface border border-line/40 shadow-card" },
] as const;

/** Beranda space yang belum punya akun (acuan beranda_kosong). */
export function Onboarding({ canAdd }: { canAdd: boolean }) {
  return (
    <div className="flex flex-col gap-4 lg:col-span-12">
      <div className="latar-header on-header relative flex flex-col items-start gap-2 overflow-hidden rounded-card p-6 text-white">
        <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-8 size-56 rounded-full bg-white/10" />
        <p className="rounded-full bg-ink/40 px-4 py-1 text-xs font-medium">Space baru siap dipakai</p>
        <p className="text-sm font-medium">Total saldo aktif Rp0</p>
        <h2 className="relative max-w-md font-display text-2xl font-bold lg:text-3xl">Mulai dari dompet pertamamu</h2>
        <p className="relative max-w-xl rounded-tile bg-ink/40 p-4 text-sm">
          Space ini belum punya catatan keuangan. Tambah satu dompet dulu supaya saldo, transaksi, dan ringkasan bulanan mulai terbentuk.
        </p>
        {canAdd ? (
          <ButtonLink href="/lainnya/wallet" variant="secondary" className="relative mt-2">
            Tambah akun pertama
          </ButtonLink>
        ) : (
          <p className="relative text-sm font-semibold">Minta owner space-nya buat nambahin dompet dulu, ya.</p>
        )}
      </div>
      <h2 className="font-display text-base font-semibold">Cara mulai di TAMI</h2>
      <ol className="grid gap-4 lg:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className={`flex flex-col gap-2 rounded-card p-4 ${step.tone}`}>
            <span className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-full bg-white">
                <Icon name={step.icon} />
              </span>
              <span className="rounded-full bg-white px-2 py-1 text-xs font-medium">Langkah {i + 1}</span>
            </span>
            <h3 className="font-display text-base font-semibold">{step.title}</h3>
            <p className="text-sm">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
