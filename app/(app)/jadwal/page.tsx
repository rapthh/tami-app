import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { SavingsPage } from "@/components/savings/savings";
import { getAccounts } from "@/lib/accounts-data";
import { getSavings } from "@/lib/savings-data";
import { dateString } from "@/lib/transactions";

export const metadata: Metadata = { title: "Jadwal" };

export default async function Jadwal() {
  const [accounts, data] = await Promise.all([getAccounts(), getSavings()]);
  if (!accounts || !data) throw new Error("Gagal membaca tabungan");

  return (
    <PageBody>
      <SavingsPage savings={data.savings} deposits={data.deposits} accounts={accounts} serverToday={dateString(new Date(), "Asia/Jakarta")} />
    </PageBody>
  );
}
