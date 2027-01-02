import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4 lg:grid lg:grid-cols-[1fr_300px] lg:items-start">
        <Skeleton className="h-56" />
        <Skeleton className="h-80" />
      </SkeletonStatus>
    </PageBody>
  );
}
