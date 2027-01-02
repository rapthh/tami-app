import type { Metadata } from "next";
import { Goals } from "@/components/goals/goals";
import { PageBody } from "@/components/page";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { getGoalEntries, getGoals } from "@/lib/goals-data";
import { dateString } from "@/lib/transactions";

export const metadata: Metadata = { title: "Goals" };

export default async function Halaman() {
  const [accounts, goals, entries] = await Promise.all([getAccounts(), getGoals(), getGoalEntries()]);
  // Gagal dibaca: error.tsx, jangan sampai tampil "Belum ada goal".
  if (!accounts || !goals || !entries) throw new Error("Gagal membaca Goals");

  return (
    <PageBody>
      <Goals goals={goals} entries={entries} total={totalBalance(accounts)} serverToday={dateString(new Date(), "Asia/Jakarta")} />
    </PageBody>
  );
}
