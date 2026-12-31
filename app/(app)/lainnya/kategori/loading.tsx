import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4">
        <Skeleton className="h-18" />
        <Skeleton className="h-56" />
      </SkeletonStatus>
    </PageBody>
  );
}
