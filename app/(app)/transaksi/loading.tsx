import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** 1024 ke atas: hero dan grafik berdampingan, lalu card tabel. */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4">
        <div className="hidden lg:grid lg:grid-cols-2 lg:gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-36 lg:hidden" />
        <Skeleton className="h-42 lg:hidden" />
        <Skeleton className="h-56 lg:h-96" />
      </SkeletonStatus>
    </PageBody>
  );
}
