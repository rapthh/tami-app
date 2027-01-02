import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { Ledger } from "@/components/transactions/ledger";
import { rights } from "@/components/transactions/rights";
import { getAccounts } from "@/lib/accounts-data";
import { getMembers } from "@/lib/members-data";
import { activeSpace } from "@/lib/spaces-data";
import { dateString, monthOf, parseMonth } from "@/lib/transactions";
import { getCategories, getLatest, getMonthRows, getMonthTotals } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Transaksi" };

type Params = { bulan?: string | string[]; jenis?: string | string[] };

export default async function Transaksi({ searchParams }: { searchParams: Promise<Params> }) {
  const { bulan, jenis } = await searchParams;
  const today = dateString(new Date(), "Asia/Jakarta");
  const current = monthOf(today);
  const [accounts, categories, latest, members, context] = await Promise.all([getAccounts(), getCategories(), getLatest(), getMembers(), activeSpace()]);
  const access = rights(members);

  // Paling akhir bulan berjalan atau bulan transaksi terbaru, mana yang lebih baru.
  const maxMonth = latest?.date && monthOf(latest.date) > current ? monthOf(latest.date) : current;
  const month = parseMonth(bulan, current, maxMonth);
  const [rows, totals] = await Promise.all([getMonthRows(month), getMonthTotals(month)]);
  const failed = !latest || !rows || !totals;

  // Gagal saat membuka halaman: error.tsx. Gagal saat ganti bulan (?bulan): pesan di dalam halaman.
  if (!accounts || !categories || !context || (failed && bulan === undefined)) throw new Error("Gagal membaca transaksi");

  return (
    <PageBody spaceId={context.spaceId}>
      <Ledger
        month={month}
        canEdit={access.edit}
        canArchive={access.archive}
        maxMonth={maxMonth}
        serverToday={today}
        rows={failed ? null : rows}
        cash={failed ? null : totals.income - totals.expense}
        recorded={Boolean(latest?.date)}
        accounts={accounts}
        categories={categories}
        lastAccountId={latest?.accountId ?? null}
        initialFilter={jenis === "income" || jenis === "expense" ? jenis : "all"}
      />
    </PageBody>
  );
}
