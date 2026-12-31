import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus>
        <Skeleton className="h-56" />
      </SkeletonStatus>
    </PageBody>
  );
}
