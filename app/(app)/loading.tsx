import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** Beranda: HP tetap ringkas; 1024 ke atas meniru susunan beranda_loading. */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4 xl:grid xl:grid-cols-[1fr_300px] xl:items-start">
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
          <Skeleton className="h-22 lg:col-span-8 lg:h-72" />
          <Skeleton className="h-56 lg:col-span-4 lg:h-72" />
          <Skeleton className="hidden lg:col-span-4 lg:block lg:h-48" />
          <Skeleton className="hidden lg:col-span-8 lg:block lg:h-48" />
          <Skeleton className="hidden lg:col-span-12 lg:block lg:h-56" />
        </div>
        <div className="hidden flex-col gap-4 xl:flex">
          <Skeleton className="h-72" />
          <Skeleton className="h-56" />
        </div>
      </SkeletonStatus>
    </PageBody>
  );
}
