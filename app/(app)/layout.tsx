import { BottomNav } from "@/components/bottom-nav";
import { SideNav } from "@/components/side-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SideNav />
      <main className="pb-[calc(max(16px,env(safe-area-inset-bottom)+8px)+88px)] md:pb-0 md:pl-20 lg:pl-64">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
