import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** Saringan, lalu dua card, lalu tren dan goals (1024 ke atas berdampingan). */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4">
        <Skeleton className="h-44 sm:h-32 lg:h-26" />
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
          <Skeleton className="h-96 sm:h-64 lg:h-96 xl:h-64" />
          <Skeleton className="h-48 lg:h-auto" />
        </div>
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
          <Skeleton className="h-56 lg:col-span-7 lg:h-80" />
          <Skeleton className="h-56 lg:col-span-5 lg:h-80" />
        </div>
      </SkeletonStatus>
    </PageBody>
  );
}
