import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { Screen } from "@/components/screen";
import { SideNav } from "@/components/side-nav";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { firstName, initials } from "@/lib/format";
import { sessionUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Lapis kedua sesudah proxy.ts, kalau suatu saat matcher-nya terlewat.
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  // Layout ini tidak tertangkap error.tsx, jadi getAccounts tidak pernah melempar: gagal = null.
  const accounts = await getAccounts();
  const total = accounts && totalBalance(accounts);

  const header = {
    initials: initials(user.name, user.email),
    firstName: firstName(user.name),
    month: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()),
    // Angka utama per menu, dalam rupiah. Selain total saldo belum ada datanya.
    amounts: { "/": total, "/transaksi": 0, "/jadwal": 0, "/goals": 0, "/lainnya": total, "/lainnya/wallet": total },
  };

  return (
    <>
      <SideNav />
      <main className="overflow-x-clip pb-[calc(max(16px,env(safe-area-inset-bottom)+8px)+88px)] md:pb-0 md:pl-20 lg:pl-64">
        <Screen group="app" header={header}>
          {children}
        </Screen>
      </main>
      <BottomNav />
    </>
  );
}
