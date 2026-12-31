"use client";

import { LoadError } from "@/components/load-error";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <LoadError retry={retry} />;
}
