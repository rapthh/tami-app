import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "My Spaces" };

export default function Halaman() {
  return (
    <PageBody>
      <EmptyState icon="workspaces" title="Space bareng belum dibuka" description="Nanti kamu bisa bikin dan gabung space berdua atau rame-rame." badge="Segera hadir" />
    </PageBody>
  );
}
