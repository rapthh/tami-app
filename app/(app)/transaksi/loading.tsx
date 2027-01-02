import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** 1024 ke atas: hero dan grafik berdampingan, lalu card tabel. */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4">
        <div className="hidden lg:grid lg:grid-cols-2 lg:gap-4">
          <div className="latar-header flex h-48 flex-col gap-4 rounded-card p-6">
            <span className="h-6 w-40 rounded-full bg-white/25" />
            <span className="h-9 w-56 rounded-full bg-white/25" />
            <span className="mt-auto h-12 w-64 rounded-full bg-white/25" />
          </div>
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-36 lg:hidden" />
        <Skeleton className="h-42 lg:hidden" />
        <Skeleton className="h-56 lg:hidden" />
        <div className="hidden flex-col gap-2 rounded-card bg-surface p-4 shadow-card lg:flex">
          <Skeleton round className="h-10 w-80" />
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      </SkeletonStatus>
    </PageBody>
  );
}
