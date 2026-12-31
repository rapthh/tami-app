"use client";

import { LoadError } from "@/components/load-error";
import { PageBody } from "@/components/page";

// retry, bukan reset: isinya diambil ulang dari server.
export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <PageBody>
      <LoadError retry={retry} />
    </PageBody>
  );
}
