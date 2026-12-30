import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Jadwal" };

export default function Jadwal() {
  return (
    <>
      <PageHeader title="Jadwal" />
      <PageBody>
        <EmptyState
          icon="event_repeat"
          title="Jadwal nabung lagi disiapin"
          description="Nanti kamu bisa bikin checklist biar rajin nabung."
          badge="Segera hadir"
        />
      </PageBody>
    </>
  );
}
