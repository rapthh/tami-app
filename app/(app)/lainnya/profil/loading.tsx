import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

/** 1024 ke atas: dua kolom seperti halaman profil. */
export default function Loading() {
  return (
    <PageBody>
      <SkeletonStatus className="gap-4 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
          <Skeleton className="h-120" />
        </div>
        <Skeleton className="hidden lg:block lg:h-36" />
      </SkeletonStatus>
    </PageBody>
  );
}
