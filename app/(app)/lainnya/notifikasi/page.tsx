import type { Metadata } from "next";
import { Notices } from "@/components/notifications/notices";
import { PageBody } from "@/components/page";
import { getNotices } from "@/lib/notifications-data";

export const metadata: Metadata = { title: "Notifikasi" };

export default async function Halaman() {
  const notices = await getNotices();
  if (!notices) throw new Error("Gagal membaca notifikasi");

  return (
    <PageBody>
      <Notices notices={notices} />
    </PageBody>
  );
}
