import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { SavingsPage } from "@/components/savings/savings";
import { getAccounts } from "@/lib/accounts-data";
import { getSavings } from "@/lib/savings-data";
import { activeSpace } from "@/lib/spaces-data";
import { dateString } from "@/lib/transactions";

export const metadata: Metadata = { title: "Jadwal" };

export default async function Jadwal() {
  const [accounts, data, context] = await Promise.all([getAccounts(), getSavings(), activeSpace()]);
  if (!accounts || !data || !context) throw new Error("Gagal membaca tabungan");

  return (
    <PageBody spaceId={context.spaceId}>
      <SavingsPage savings={data.savings} deposits={data.deposits} accounts={accounts} serverToday={dateString(new Date(), "Asia/Jakarta")} />
    </PageBody>
  );
}
