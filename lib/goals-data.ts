// Bacaan Goals untuk Server Component. Aksesnya dijaga RLS. null = gagal dibaca; jangan dianggap kosong.
import { cache } from "react";
import type { Goal, GoalEntry } from "./goals";
import { readAll } from "./read-all";
import { savedTotal } from "./savings";
import { getSavings } from "./savings-data";
import { activeSpace } from "./spaces-data";

/** Setoran milik tabungan yang disambung. Tabungan yang diarsipkan tidak dihitung. */
const depositsOf = ({ savings, deposits }: NonNullable<Awaited<ReturnType<typeof getSavings>>>, id: string | null) =>
  savings.some((item) => item.id === id && !item.archived_at) ? deposits.filter((d) => d.savings_id === id) : [];

/** Semua goal termasuk yang diarsipkan, dengan jumlah terkumpulnya. */
export const getGoals = cache(async (): Promise<Goal[] | null> => {
  const space = await activeSpace();
  if (!space) return null;
  const [goals, totals, savings] = await Promise.all([
    space.supabase.from("goals").select("id, name, target, start_date, target_date, created_at, archived_at, savings_id").eq("space_id", space.spaceId).order("created_at"),
    space.supabase.from("goal_totals").select("goal_id, total"),
    getSavings(),
  ]);
  const error = goals.error ?? totals.error;
  if (error || !savings) {
    console.error("Gagal membaca goals:", error?.code);
    return null;
  }
  const byId = new Map(totals.data!.map((row) => [row.goal_id, Number(row.total)]));
  return (goals.data as Omit<Goal, "total" | "linked">[]).map((goal) => {
    const linked = savedTotal(depositsOf(savings, goal.savings_id));
    return { ...goal, linked, total: (byId.get(goal.id) ?? 0) + linked };
  });
});

/** Kontribusi yang berlaku, terbaru di atas. */
export async function getGoalEntries(): Promise<GoalEntry[] | null> {
  const space = await activeSpace();
  if (!space) return null;
  const [goals, savings] = await Promise.all([getGoals(), getSavings()]);
  if (!goals || !savings) return null;
  const { data, error } = await readAll<GoalEntry>((from, to) =>
    space.supabase
      .from("goal_entries")
      .select("id, goal_id, amount, date, note, from_account_id, to_account_id", { count: "exact" })
      .eq("space_id", space.spaceId)
      .is("archived_at", null)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  if (!data) {
    console.error("Gagal membaca kontribusi:", error?.code);
    return null;
  }
  const linked = goals.flatMap((goal) =>
    depositsOf(savings, goal.savings_id).map(({ id, amount, date, from_account_id, to_account_id }) => ({
      id,
      goal_id: goal.id,
      amount,
      date,
      note: "",
      from_account_id,
      to_account_id,
      deposit: true,
    })),
  );
  return [...data, ...linked].sort((a, b) => b.date.localeCompare(a.date));
}
