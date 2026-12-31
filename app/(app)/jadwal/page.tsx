import type { Metadata } from "next";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Jadwal" };

export default function Jadwal() {
  return (
    <PageBody>
      <Card>
        <div className="flex items-center gap-4">
          <MenuRow icon="event_repeat" tone="blue" title="Cuma catatan" description="Centang jadwal nggak mengubah saldo kamu." />
        </div>
      </Card>
      <EmptyState
        icon="event_repeat"
        title="Jadwal nabung lagi disiapin"
        description="Nanti kamu bisa bikin checklist biar rajin nabung."
        badge="Segera hadir"
      />
    </PageBody>
  );
}
