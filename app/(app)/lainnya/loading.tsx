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
        <div className="muat-tunda flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-18" />
          ))}
        </div>
      </PageBody>
    </>
  );
}
