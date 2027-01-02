import type { Metadata } from "next";
import { Goals } from "@/components/goals/goals";
import { PageBody } from "@/components/page";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { getGoalEntries, getGoals } from "@/lib/goals-data";
import { savedTotal } from "@/lib/savings";
import { getSavings } from "@/lib/savings-data";
import { dateString } from "@/lib/transactions";

export const metadata: Metadata = { title: "Goals" };

export default async function Halaman() {
  const [accounts, goals, entries, savings] = await Promise.all([getAccounts(), getGoals(), getGoalEntries(), getSavings()]);
  // Gagal dibaca: error.tsx, jangan sampai tampil "Belum ada goal".
  if (!accounts || !goals || !entries || !savings) throw new Error("Gagal membaca Goals");

  return (
    <PageBody>
      <Goals goals={goals} entries={entries} saved={savedTotal(savings.deposits.filter((d) => savings.savings.some((s) => s.id === d.savings_id && !s.archived_at)))}
        total={totalBalance(accounts)} serverToday={dateString(new Date(), "Asia/Jakarta")} />
    </PageBody>
  );
}
