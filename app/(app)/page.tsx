import type { Metadata } from "next";
import { HeaderTotal } from "@/components/header-total";
import { Aside, GoalsPanel, Hero, InOut, WalletPanel } from "@/components/home/desktop";
import { PageBody } from "@/components/page";
import { RecentTransactions } from "@/components/transactions/recent";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { WalletSummary } from "@/components/wallet/summary";
import { activeAccounts, totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { formatRupiah } from "@/lib/format";
import { percent } from "@/lib/goals";
import { getGoals } from "@/lib/goals-data";
import { dateString, monthOf } from "@/lib/transactions";
import { getCategories, getLatest, getMonthRows, getMonthTotals, getRecent } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Beranda" };

type SummaryProps = { label: string; href: string; icon: IconName; circle: string; value?: number | null };

/** Card ringkas. Tanpa `value` artinya fiturnya belum ada; null = gagal dibaca. */
function Summary({ label, href, icon, circle, value }: SummaryProps) {
  return (
    <Card href={href} className="flex-1 basis-[calc(50%-4px)] lg:basis-0">
      <span className="flex items-center justify-between">
        <span className={`flex size-8 items-center justify-center rounded-full ${circle}`}>
          <Icon name={icon} size={16} />
        </span>
        <span className="flex text-muted">
          <Icon name="arrow_outward" size={16} />
        </span>
      </span>
      <span className="text-sm text-muted">{label}</span>
      {value === undefined ? (
        <span className="text-xs text-muted">Segera hadir</span>
      ) : value === null ? (
        <span className="text-xs text-muted">Belum kebaca</span>
      ) : (
        <span className="font-display text-lg font-semibold tabular-nums whitespace-nowrap">{formatRupiah(value)}</span>
      )}
    </Card>
  );
}

function Section({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function Beranda() {
  // Gagal dibaca: error.tsx, jangan sampai tampil Rp0, "Belum ada akun", atau "Belum ada transaksi".
  const today = dateString(new Date(), "Asia/Jakarta");
  const month = monthOf(today);
  const [accounts, categories, totals, recent, latest, goals, rows] = await Promise.all([
    getAccounts(),
    getCategories(),
    getMonthTotals(month),
    getRecent(),
    getLatest(),
    getGoals(),
    getMonthRows(month),
  ]);
  if (!accounts || !categories || !totals || !recent || !latest) throw new Error("Gagal membaca Beranda");

  const active = goals?.filter((goal) => !goal.archived_at) ?? [];
  const allocated = goals && active.reduce((sum, goal) => sum + goal.total, 0);

  return (
    <PageBody>
      <HeaderTotal value={totalBalance(accounts)} />
      <div className="xl:grid xl:grid-cols-[1fr_300px] xl:items-start xl:gap-4">
        {/* HP dan rail: kartu ringkas, wallet, transaksi, goals. 1024 ke atas: susunan beranda_desktop. */}
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:gap-4">
          {/* flex-wrap, bukan grid: card yang nominalnya tidak muat setengah baris mengambil satu baris penuh. */}
          <div className="flex flex-wrap gap-2 lg:hidden">
            <Summary label="Pemasukan" href="/transaksi?jenis=income" icon="arrow_downward" circle="bg-lavender text-income-strong" value={totals.income} />
            <Summary label="Pengeluaran" href="/transaksi?jenis=expense" icon="arrow_upward" circle="bg-lavender text-expense-strong" value={totals.expense} />
            {/* Yang sedang disisihkan. Gagal baca goals tidak menjatuhkan Beranda. */}
            <Summary label="Goals" href="/goals" icon="flag" circle="bg-blue text-ink" value={allocated} />
            <Summary label="Jadwal" href="/jadwal" icon="event_repeat" circle="bg-blue text-ink" />
          </div>
          <Hero total={totalBalance(accounts)} income={totals.income} expense={totals.expense} />
          <WalletPanel accounts={activeAccounts(accounts)} />
          <InOut income={totals.income} expense={totals.expense} month={month} />
          <GoalsPanel goals={active} />
          <Section title="My Wallet" className="lg:hidden">
            <WalletSummary accounts={activeAccounts(accounts)} />
          </Section>
          <Section title="Transaksi terbaru" className="lg:col-span-12">
            <RecentTransactions transactions={recent} accounts={accounts} categories={categories} lastAccountId={latest.accountId} />
          </Section>
          {active.length > 0 && (
            <Section title="Goals" className="lg:hidden">
              <Card href="/goals">
                <span className="flex flex-col gap-4">
                  {active.slice(0, 2).map((goal) => (
                    <span key={goal.id} className="flex flex-col gap-1">
                      <span className="flex justify-between gap-2 text-sm font-semibold">
                        <span className="truncate">{goal.name}</span>
                        <span className="tabular-nums">{percent(goal)}%</span>
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-lavender">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${percent(goal)}%` }} />
                      </span>
                      <span className="text-xs text-muted">
                        {formatRupiah(goal.total)} dari {formatRupiah(goal.target)}
                      </span>
                    </span>
                  ))}
                </span>
              </Card>
            </Section>
          )}
        </div>
        <Aside today={today} rows={(rows ?? []).filter((row) => !row.archived_at)} accounts={accounts} categories={categories} />
      </div>
    </PageBody>
  );
}
