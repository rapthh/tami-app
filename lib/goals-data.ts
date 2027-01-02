// Bacaan Goals untuk Server Component. Aksesnya dijaga RLS. null = gagal dibaca; jangan dianggap kosong.
import { cache } from "react";
import type { Goal, GoalEntry } from "./goals";
import { personalSpace } from "./transactions-data";

/** Semua goal termasuk yang diarsipkan, dengan jumlah terkumpulnya. */
export const getGoals = cache(async (): Promise<Goal[] | null> => {
  const space = await personalSpace();
  if (!space) return null;
  const [goals, totals] = await Promise.all([
    space.supabase.from("goals").select("id, name, target, start_date, target_date, created_at, archived_at").eq("space_id", space.spaceId).order("created_at"),
    space.supabase.from("goal_totals").select("goal_id, total"),
  ]);
  const error = goals.error ?? totals.error;
  if (error) {
    console.error("Gagal membaca goals:", error.code);
    return null;
  }
  const byId = new Map(totals.data!.map((row) => [row.goal_id, Number(row.total)]));
  return (goals.data as Omit<Goal, "total">[]).map((goal) => ({ ...goal, total: byId.get(goal.id) ?? 0 }));
});

/** Kontribusi yang berlaku, terbaru di atas. shortcut: paling banyak 1000 (batas API); tambah halaman kalau sudah mentok. */
export async function getGoalEntries(): Promise<GoalEntry[] | null> {
  const space = await personalSpace();
  if (!space) return null;
  const { data, error } = await space.supabase
    .from("goal_entries")
    .select("id, goal_id, amount, date, note")
    .eq("space_id", space.spaceId)
    .is("archived_at", null)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Gagal membaca kontribusi:", error.code);
    return null;
  }
  return data as GoalEntry[];
}
