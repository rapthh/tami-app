import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Goals" };

export default function Goals() {
  return (
    <PageBody>
      <EmptyState
        icon="flag"
        title="Goals lagi disiapin"
        description="Nanti kamu bisa pasang target buat tabungan kamu."
        badge="Segera hadir"
      />
    </PageBody>
  );
}
