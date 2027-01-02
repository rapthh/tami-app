"use client";

import { usePathname } from "next/navigation";
import { Calendar } from "@/components/home/desktop";
import { PageBody } from "@/components/page";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { dateString } from "@/lib/transactions";

const BAR = "rounded-full bg-white/25";

/** Beranda: HP tetap ringkas; 1024 ke atas meniru susunan beranda_loading. Rute lain: blok polos. */
export default function Loading() {
  const home = usePathname() === "/";
  if (!home) {
    return (
      <PageBody>
        <SkeletonStatus className="gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-56" />
        </SkeletonStatus>
      </PageBody>
    );
  }
  return (
    <PageBody>
      <div className="xl:grid xl:grid-cols-[1fr_300px] xl:items-start xl:gap-4">
        <SkeletonStatus className="gap-4">
          <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12">
            <Skeleton className="h-22 lg:hidden" />
            <div aria-hidden="true" className="latar-header hidden h-72 items-center gap-4 rounded-card p-6 lg:col-span-8 lg:flex">
              <div className="flex flex-1 flex-col gap-4">
                <span className={`h-4 w-28 ${BAR}`} />
                <span className={`h-10 w-64 max-w-full ${BAR}`} />
                <span className={`h-6 w-56 max-w-full ${BAR}`} />
                <span className={`h-8 w-72 max-w-full ${BAR}`} />
                <span className={`h-12 w-44 ${BAR}`} />
              </div>
              <span className="size-36 shrink-0 rounded-full border-12 border-white/25" />
            </div>
            <div aria-hidden="true" className="flex flex-col gap-2 rounded-card bg-surface p-4 shadow-card lg:col-span-4">
              <Skeleton round className="h-6 w-28" />
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
            <Skeleton className="hidden lg:col-span-4 lg:block lg:h-48" />
            <Skeleton className="hidden lg:col-span-8 lg:block lg:h-48" />
            <div aria-hidden="true" className="flex flex-col gap-2 rounded-card bg-surface p-4 shadow-card lg:col-span-12">
              <Skeleton round className="h-6 w-40" />
              <div className="grid gap-2 lg:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            </div>
          </div>
        </SkeletonStatus>
        <div className="hidden flex-col gap-4 xl:flex">
          <Calendar today={dateString(new Date(), "Asia/Jakarta")} rows={[]} />
          <Skeleton className="h-56" />
        </div>
      </div>
    </PageBody>
  );
}
