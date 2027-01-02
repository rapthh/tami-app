// Notifikasi space yang sedang dibuka. null = gagal dibaca.
import { cache } from "react";
import { getGoals } from "./goals-data";
import { getMembers } from "./members-data";
import { buildNotices, type Notice, type OtherEntry } from "./notifications";
import { getSavings } from "./savings-data";
import { activeSpace } from "./spaces-data";
import { dateString } from "./transactions";

export const getNotices = cache(async (): Promise<Notice[] | null> => {
  const context = await activeSpace();
  if (!context) return null;
  const [savings, goals, members, entries] = await Promise.all([
    getSavings(),
    getGoals(),
    getMembers(),
    // Catatan sendiri dibuang sebelum limit, supaya tidak menggusur catatan anggota lain.
    getMembers().then((list) => {
      const me = list?.find((member) => member.me)?.user_id;
      if (!me) return null;
      return context.supabase
        .from("transactions")
        .select("id, kind, amount, date, created_at, created_by, note, adjustment")
        .eq("space_id", context.spaceId)
        .is("archived_at", null)
        .neq("created_by", me)
        .order("created_at", { ascending: false })
        .limit(20);
    }),
  ]);
  if (!savings || !goals || !members || !entries || entries.error) return null;
  return buildNotices({ today: dateString(new Date(), "Asia/Jakarta"), ...savings, goals, members, entries: entries.data as OtherEntry[] });
});
