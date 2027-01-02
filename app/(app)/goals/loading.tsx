import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** Banner proporsi, lalu card goal; 1024 ke atas dua kolom seperti daftar_goals. */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4">
        <Skeleton className="h-56 lg:h-42" />
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
          <Skeleton className="h-42 lg:h-56" />
          <Skeleton className="h-42 lg:h-56" />
        </div>
      </SkeletonStatus>
    </PageBody>
  );
}
