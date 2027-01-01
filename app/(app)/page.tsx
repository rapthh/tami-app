import type { Metadata } from "next";
import { HeaderTotal } from "@/components/header-total";
import { PageBody } from "@/components/page";
import { RecentTransactions } from "@/components/transactions/recent";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { WalletSummary } from "@/components/wallet/summary";
import { activeAccounts, totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { formatRupiah } from "@/lib/format";
import { dateString, monthOf } from "@/lib/transactions";
import { getCategories, getLatest, getMonthTotals, getRecent } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Beranda" };

type SummaryProps = { label: string; href: string; icon: IconName; circle: string; value?: number };

/** Card ringkas. Tanpa `value` artinya fiturnya belum ada. */
function Summary({ label, href, icon, circle, value }: SummaryProps) {
  return (
    <Card href={href} className="flex-1 basis-[calc(50%-4px)]">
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
      ) : (
        <span className="font-display text-lg font-semibold tabular-nums whitespace-nowrap">{formatRupiah(value)}</span>
      )}
    </Card>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function Beranda() {
  // Gagal dibaca: error.tsx, jangan sampai tampil Rp0, "Belum ada akun", atau "Belum ada transaksi".
  const month = monthOf(dateString(new Date(), "Asia/Jakarta"));
  const [accounts, categories, totals, recent, latest] = await Promise.all([
    getAccounts(),
    getCategories(),
    getMonthTotals(month),
    getRecent(),
    getLatest(),
  ]);
  if (!accounts || !categories || !totals || !recent || !latest) throw new Error("Gagal membaca Beranda");

  return (
    <PageBody>
      <HeaderTotal value={totalBalance(accounts)} />
      <div className="flex flex-col gap-6">
        {/* flex-wrap, bukan grid: card yang nominalnya tidak muat setengah baris mengambil satu baris penuh. */}
        <div className="flex flex-wrap gap-2">
          <Summary label="Pemasukan" href="/transaksi?jenis=income" icon="arrow_downward" circle="bg-lavender text-income-strong" value={totals.income} />
          <Summary label="Pengeluaran" href="/transaksi?jenis=expense" icon="arrow_upward" circle="bg-lavender text-expense-strong" value={totals.expense} />
          <Summary label="Goals" href="/goals" icon="flag" circle="bg-blue text-ink" />
          <Summary label="Jadwal" href="/jadwal" icon="event_repeat" circle="bg-blue text-ink" />
        </div>
        <Section title="My Wallet">
          <WalletSummary accounts={activeAccounts(accounts)} />
        </Section>
        <Section title="Transaksi terbaru">
          <RecentTransactions transactions={recent} accounts={accounts} categories={categories} lastAccountId={latest.accountId} />
        </Section>
      </div>
    </PageBody>
  );
}
