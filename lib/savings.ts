// Logika murni tabungan dan jadwal (tanpa DOM dan Supabase). Batas yang sama dijaga database.
import { isUuid, MAX_BALANCE } from "./accounts.ts";

export type Frequency = "daily" | "weekly" | "monthly";
export const FREQUENCIES = { daily: "Harian", weekly: "Mingguan", monthly: "Bulanan" } as const;

export type Deposit = { id: string; savings_id: string; from_account_id: string; to_account_id: string; amount: number; date: string };
export type Savings = {
  id: string;
  name: string;
  /** null = tanpa jadwal. */
  frequency: Frequency | null;
  amount: number | null;
  start_date: string;
  archived_at: string | null;
  accountIds: string[];
};

export const checkSavingsName = (value: string) => {
  const name = value.trim();
  if (!name) return "Kasih nama tabungannya dulu, ya.";
  if ([...name].length > 40) return "Kepanjangan, maksimal 40 karakter.";
};

/** Kunci periode sebuah tanggal: hari itu, Senin minggu itu, atau bulannya. */
export function period(date: string, frequency: Frequency) {
  if (frequency === "daily") return date;
  if (frequency === "monthly") return date.slice(0, 7);
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** Kunci periode terakhir (paling lama dulu), paling banyak `count`, tidak sebelum jadwalnya mulai. */
export function recentPeriods(frequency: Frequency, start: string, today: string, count = 5) {
  const keys: string[] = [];
  const first = period(start, frequency);
  let date = today;
  while (keys.length < count && period(date, frequency) >= first) {
    const key = period(date, frequency);
    keys.unshift(key);
    // Mundur ke hari terakhir periode sebelumnya.
    const before = new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`);
    before.setUTCDate(before.getUTCDate() - 1);
    date = before.toISOString().slice(0, 10);
  }
  return keys;
}

/** Sudah nabung di periode berjalan? */
export const doneThisPeriod = (savings: Savings, deposits: readonly Deposit[], today: string) =>
  savings.frequency !== null &&
  deposits.some((d) => d.savings_id === savings.id && period(d.date, savings.frequency!) === period(today, savings.frequency!));

export const savedTotal = (deposits: readonly Deposit[]) => deposits.reduce((sum, d) => sum + d.amount, 0);

export type SavingsInput = Pick<Savings, "id" | "name" | "frequency" | "amount" | "start_date" | "accountIds">;

export function parseSavingsInput(input: unknown): SavingsInput | null {
  const { id, name, frequency, amount, start_date, accountIds } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || typeof name !== "string" || checkSavingsName(name)) return null;
  if (typeof start_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(start_date)) return null;
  if (!Array.isArray(accountIds) || !accountIds.length || !accountIds.every(isUuid)) return null;
  const scheduled = frequency !== null;
  if (scheduled && (typeof frequency !== "string" || !(frequency in FREQUENCIES))) return null;
  if (scheduled && (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_BALANCE)) return null;
  return {
    id,
    name: name.trim(),
    frequency: frequency as Frequency | null,
    amount: scheduled ? (amount as number) : null,
    start_date,
    accountIds: [...new Set(accountIds as string[])],
  };
}
