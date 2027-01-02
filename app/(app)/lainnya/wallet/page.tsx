import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { Wallet } from "@/components/wallet/wallet";
import { getAccountActivity, getAllAccounts } from "@/lib/accounts-data";
import { activeSpace } from "@/lib/spaces-data";

export const metadata: Metadata = { title: "My Wallet" };

export default async function MyWallet() {
  // Gagal dibaca: error.tsx, jangan sampai tampil "Belum ada akun".
  const [accounts, context, activity] = await Promise.all([getAllAccounts(), activeSpace(), getAccountActivity()]);
  if (!accounts || !context || !activity) throw new Error("Gagal membaca akun");

  return (
    <PageBody>
      <Wallet
        /* My Wallet hanya dompet milik sendiri. */ accounts={accounts.filter((account) => account.mine !== false)} spaces={context.spaces} activeId={context.spaceId} activity={activity} />
    </PageBody>
  );
}
