import type { Metadata } from "next";
import { HeaderTotal } from "@/components/header-total";
import { PageBody } from "@/components/page";
import { Wallet } from "@/components/wallet/wallet";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";

export const metadata: Metadata = { title: "My Wallet" };

export default async function MyWallet() {
  // Gagal dibaca: error.tsx, jangan sampai tampil "Belum ada akun".
  const accounts = await getAccounts();
  if (!accounts) throw new Error("Gagal membaca akun");

  return (
    <PageBody>
      <HeaderTotal value={totalBalance(accounts)} />
      <Wallet accounts={accounts} />
    </PageBody>
  );
}
