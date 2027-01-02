import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Import" };

export default function Halaman() {
  return (
    <PageBody>
      <EmptyState icon="upload_file" title="Import lagi disiapin" description="Nanti kamu bisa unggah foto struk, screenshot, atau PDF mutasi." badge="Segera hadir" />
    </PageBody>
  );
}
