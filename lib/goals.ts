// Logika murni Goals (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`. DESIGN.md bagian 15.
// Batas yang sama dijaga database (supabase/migrations).
import { isUuid, MAX_BALANCE } from "./accounts.ts";
import { checkNote, MIN_DATE } from "./transactions.ts";

export type Goal = {
  id: string;
  name: string;
  target: number;
  start_date: string;
  target_date: string;
  created_at: string;
  archived_at: string | null;
  /** Tabungan yang disambung (opsional). */
  savings_id: string | null;
  /** Jumlah kontribusi yang tidak dibatalkan, ditambah setoran tabungan yang disambung. */
  total: number;
  /** Bagian total yang berasal dari setoran tabungan. */
  linked: number;
};

export type GoalEntry = {
  id: string;
  goal_id: string;
  amount: number;
  date: string;
  note: string;
  /** Kosong di kontribusi lama. */
  from_account_id: string | null;
  to_account_id: string | null;
  /** true = setoran tabungan yang disambung ke goal ini. */
  deposit?: boolean;
};

export const checkGoalName = (value: string) => {
  const name = value.trim();
  if (!name) return "Kasih nama goalnya dulu, ya.";
  if ([...name].length > 40) return "Kepanjangan, maksimal 40 karakter.";
};
export const checkTarget = (amount: number) =>
  amount < 1 ? "Isi targetnya dulu, ya." : amount > MAX_BALANCE ? "Kegedean, maksimal Rp99.999.999.999." : undefined;
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
export const checkStartDate = (date: string) =>
  !isDate(date) ? "Pilih tanggal mulainya dulu, ya." : date < MIN_DATE ? "Kelamaan. Paling awal 1 Januari 2000." : undefined;
export const checkTargetDate = (date: string, start: string) =>
  !isDate(date) ? "Pilih tanggal targetnya dulu, ya." : date < start ? "Targetnya nggak boleh sebelum tanggal mulai." : undefined;

/**
 * Saldo yang belum disisihkan ke goal aktif mana pun. Bisa minus kalau uangnya sudah terpakai.
 * `totalBalance` sudah dikurangi semua tabungan, jadi bagian goal dari tabungan tidak dikurangi dua kali.
 */
export const freeBalance = (totalBalance: number, goals: readonly Goal[]) =>
  totalBalance - goals.reduce((sum, goal) => (goal.archived_at ? sum : sum + goal.total - goal.linked), 0);

/** Bagian goal aktif yang berasal dari setoran tabungan. */
export const linkedTotal = (goals: readonly Goal[]) => goals.reduce((sum, goal) => (goal.archived_at ? sum : sum + goal.linked), 0);

export const percent = (goal: Pick<Goal, "total" | "target">) => Math.min(100, Math.floor((goal.total / goal.target) * 100));

const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

export type Status = "Tercapai" | "Lewat target" | "Sesuai rencana" | "Aktif";

/** "Sesuai rencana": terkumpulnya minimal sejauh waktu yang sudah lewat. */
export function goalStatus(goal: Goal, today: string): Status {
  if (goal.total >= goal.target) return "Tercapai";
  if (today > goal.target_date) return "Lewat target";
  const span = days(goal.start_date, goal.target_date);
  const passed = span > 0 ? Math.max(0, days(goal.start_date, today)) / span : 1;
  return goal.total / goal.target >= passed ? "Sesuai rencana" : "Aktif";
}

/** Sisa bulan sampai target (minimal 1) dan yang perlu disisihkan per bulan. */
export function monthlyNeed(goal: Goal, today: string) {
  const months = Math.max(1, Math.ceil(days(today, goal.target_date) / 30.44));
  return { months, amount: Math.ceil(Math.max(0, goal.target - goal.total) / months) };
}

export type GoalInput = Pick<Goal, "id" | "name" | "target" | "start_date" | "target_date" | "savings_id">;

/** Pemeriksaan di server: isinya bisa apa saja. null = tolak. */
export function parseGoalInput(input: unknown): GoalInput | null {
  const { id, name, target, start_date, target_date, savings_id } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || typeof name !== "string" || checkGoalName(name)) return null;
  if (typeof target !== "number" || !Number.isInteger(target) || checkTarget(target)) return null;
  if (typeof start_date !== "string" || checkStartDate(start_date)) return null;
  if (typeof target_date !== "string" || checkTargetDate(target_date, start_date)) return null;
  if (savings_id !== null && !isUuid(savings_id)) return null;
  return { id, name: name.trim(), target, start_date, target_date, savings_id };
}

export type EntryInput = Pick<GoalEntry, "id" | "goal_id" | "amount" | "date" | "note"> & { from_account_id: string; to_account_id: string };

export function parseEntryInput(input: unknown): EntryInput | null {
  const { id, goal_id, amount, date, note, from_account_id, to_account_id } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || !isUuid(goal_id) || !isUuid(from_account_id) || !isUuid(to_account_id)) return null;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_BALANCE) return null;
  if (typeof date !== "string" || checkStartDate(date) || typeof note !== "string" || checkNote(note)) return null;
  return { id, goal_id, amount, date, note: note.trim(), from_account_id, to_account_id };
}
