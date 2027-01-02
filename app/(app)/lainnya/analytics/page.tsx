import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Analytics" };

export default function Halaman() {
  return (
    <PageBody>
      <EmptyState icon="bar_chart" title="Analytics lagi disiapin" description="Nanti di sini ada ringkasan arus kas, kategori, dan progres goals." badge="Segera hadir" />
    </PageBody>
  );
}
