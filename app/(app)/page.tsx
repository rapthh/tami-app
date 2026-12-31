import type { Metadata } from "next";
import { HeaderTotal } from "@/components/header-total";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { WalletSummary } from "@/components/wallet/summary";
import { activeAccounts, totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Beranda" };

type SummaryProps = { label: string; href: string; icon: IconName; circle: string; value?: number };

/** Card ringkas. Tanpa `value` artinya fiturnya belum ada. */
function Summary({ label, href, icon, circle, value }: SummaryProps) {
  return (
    <Card href={href} className="min-w-0">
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
        <span className="font-display text-lg font-semibold tabular-nums wrap-anywhere">{formatRupiah(value)}</span>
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
  // Gagal dibaca: error.tsx, jangan sampai tampil "Belum ada akun".
  const accounts = await getAccounts();
  if (!accounts) throw new Error("Gagal membaca akun");

  // Belum ada data.
  const income = 0;
  const expense = 0;

  return (
    <PageBody>
      <HeaderTotal value={totalBalance(accounts)} />
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-2">
          <Summary label="Pemasukan" href="/transaksi" icon="arrow_downward" circle="bg-lavender text-income-strong" value={income} />
          <Summary label="Pengeluaran" href="/transaksi" icon="arrow_upward" circle="bg-lavender text-expense-strong" value={expense} />
          <Summary label="Goals" href="/goals" icon="flag" circle="bg-blue text-ink" />
          <Summary label="Jadwal" href="/jadwal" icon="event_repeat" circle="bg-blue text-ink" />
        </div>
        <Section title="My Wallet">
          <WalletSummary accounts={activeAccounts(accounts)} />
        </Section>
        <Section title="Transaksi terbaru">
          <Card>
            <div className="flex items-center gap-4">
              <MenuRow icon="receipt_long" title="Belum ada transaksi" description="Yang terakhir dicatat bakal muncul di sini." />
            </div>
          </Card>
        </Section>
      </div>
    </PageBody>
  );
}
