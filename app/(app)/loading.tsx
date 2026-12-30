import { PageBody, PageHeader } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <PageHeader>
        <SkeletonStatus>
          <Skeleton onHeader className="h-7 w-30" />
        </SkeletonStatus>
      </PageHeader>
      <PageBody>
        <Skeleton className="muat-tunda h-56" />
      </PageBody>
    </>
  );
}
