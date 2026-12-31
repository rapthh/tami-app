import { redirect } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { Screen } from "@/components/screen";
import { SideNav } from "@/components/side-nav";
import { isLoggedIn } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Lapis kedua sesudah proxy.ts, kalau suatu saat matcher-nya terlewat.
  if (!(await isLoggedIn())) redirect("/masuk");

  return (
    <>
      <SideNav />
      <main className="overflow-x-clip pb-[calc(max(16px,env(safe-area-inset-bottom)+8px)+88px)] md:pb-0 md:pl-20 lg:pl-64">
        <Screen group="app">{children}</Screen>
      </main>
      <BottomNav />
    </>
  );
}
