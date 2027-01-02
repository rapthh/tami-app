"use server";

import { getNotices } from "@/lib/notifications-data";
import { activeSpace } from "@/lib/spaces-data";

/** Isi dropdown lonceng. Dibaca ulang tiap dibuka, dengan sesi user sendiri (dijaga RLS). null = gagal. */
export async function loadNotices() {
  const [context, notices] = await Promise.all([activeSpace(), getNotices()]);
  return context && notices ? { space: context.space.name, notices } : null;
}
