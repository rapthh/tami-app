import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { Screen } from "@/components/screen";
import { SideNav } from "@/components/side-nav";
import { totalBalance } from "@/lib/accounts";
import { getAccounts } from "@/lib/accounts-data";
import { firstName, initials } from "@/lib/format";
import { getNotices } from "@/lib/notifications-data";
import { sessionUser } from "@/lib/supabase/server";
import { activeSpace } from "@/lib/spaces-data";
import { dateString, formatSigned, monthOf } from "@/lib/transactions";
import { getCategories, getMonthTotals } from "@/lib/transactions-data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Lapis kedua sesudah proxy.ts, kalau suatu saat matcher-nya terlewat.
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  // Layout ini tidak tertangkap error.tsx, jadi bacaan data tidak pernah melempar: gagal = null.
  const month = monthOf(dateString(new Date(), "Asia/Jakarta"));
  const [accounts, totals, categories, context, notices] = await Promise.all([getAccounts(), getMonthTotals(month), getCategories(), activeSpace(), getNotices()]);
  const total = accounts && totalBalance(accounts);

  const header = {
    initials: initials(user.name, user.email),
    name: user.name,
    email: user.email,
    firstName: firstName(user.name),
    month: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()),
    date: new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()),
    total,
    space: context?.space ?? null,
    notices: notices?.map((notice) => notice.id) ?? [],
    // Angka utama menu lain. Halaman Transaksi dan Kategori menggantinya dengan bacaannya sendiri.
    figures: {
      "/transaksi": totals && formatSigned(totals.income - totals.expense),
      // Angka Goals dikirim halamannya sendiri (HeaderFigure).
      "/lainnya/kategori": categories && String(categories.filter((category) => !category.archived_at).length),
    },
  };

  return (
    <>
      <SideNav name={header.name} initials={header.initials} />
      <main className="overflow-x-clip pb-[calc(max(16px,env(safe-area-inset-bottom)+8px)+88px)] md:pb-0 md:pl-20">
        <Screen group="app" header={header}>
          {children}
        </Screen>
      </main>
      <BottomNav />
    </>
  );
}
