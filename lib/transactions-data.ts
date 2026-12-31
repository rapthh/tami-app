// Bacaan transaksi dan kategori untuk Server Component. Aksesnya dijaga RLS. null = gagal dibaca; jangan dianggap kosong.
import { cache } from "react";
import { serverClient } from "./supabase/server";
import { shiftMonth, type Category, type Transaction } from "./transactions";

const FIELDS = "id, kind, amount, date, account_id, to_account_id, category_id, note, created_at, archived_at";

export const personalSpace = cache(async () => {
  const supabase = await serverClient();
  if (!supabase) return null;
  const { data } = await supabase.from("spaces").select("id").eq("kind", "personal").maybeSingle();
  return data && { supabase, spaceId: data.id as string };
});

function failed(what: string, error: { code: string }) {
  console.error(`Gagal membaca ${what}:`, error.code);
  return null;
}

export const getCategories = cache(async (): Promise<Category[] | null> => {
  const space = await personalSpace();
  if (!space) return null;
  const { data, error } = await space.supabase
    .from("categories")
    .select("id, kind, name, icon, sort, created_at, archived_at")
    .eq("space_id", space.spaceId);
  return error ? failed("kategori", error) : (data as Category[]);
});

/** Semua transaksi satu bulan (YYYY-MM), termasuk yang diarsipkan. Diambil bertahap: API membatasi baris per permintaan. */
export async function getMonthRows(month: string): Promise<Transaction[] | null> {
  const space = await personalSpace();
  if (!space) return null;
  const rows: Transaction[] = [];
  for (;;) {
    const { data, error, count } = await space.supabase
      .from("transactions")
      .select(FIELDS, { count: "exact" })
      .eq("space_id", space.spaceId)
      .gte("date", `${month}-01`)
      .lt("date", `${shiftMonth(month, 1)}-01`)
      .order("id")
      .range(rows.length, rows.length + 999);
    if (error) return failed("transaksi", error);
    rows.push(...(data as Transaction[]));
    if (!data.length || rows.length >= (count ?? 0)) return rows;
  }
}

/** Pemasukan dan pengeluaran satu bulan, dijumlahkan database. */
export const getMonthTotals = cache(async (month: string) => {
  const space = await personalSpace();
  if (!space) return null;
  const { data, error } = await space.supabase
    .from("monthly_totals")
    .select("kind, total")
    .eq("space_id", space.spaceId)
    .eq("month", month);
  if (error) return failed("total bulanan", error);
  const of = (kind: string) => Number(data.find((row) => row.kind === kind)?.total ?? 0);
  return { income: of("income"), expense: of("expense") };
});

/** Lima transaksi terakhir menurut tanggal lalu waktu dicatat. */
export async function getRecent(): Promise<Transaction[] | null> {
  const space = await personalSpace();
  if (!space) return null;
  const { data, error } = await space.supabase
    .from("transactions")
    .select(FIELDS)
    .eq("space_id", space.spaceId)
    .is("archived_at", null)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(5);
  return error ? failed("transaksi terbaru", error) : (data as Transaction[]);
}

/** `date`: tanggal transaksi paling akhir. `accountId`: akun yang terakhir dipakai mencatat. */
export async function getLatest() {
  const space = await personalSpace();
  if (!space) return null;
  const last = (column: string) =>
    space.supabase
      .from("transactions")
      .select("date, account_id")
      .eq("space_id", space.spaceId)
      .order(column, { ascending: false })
      .limit(1);
  const [byDate, byCreated] = await Promise.all([last("date"), last("created_at")]);
  if (byDate.error || byCreated.error) return failed("transaksi terakhir", (byDate.error ?? byCreated.error)!);
  return {
    date: (byDate.data[0]?.date ?? null) as string | null,
    accountId: (byCreated.data[0]?.account_id ?? null) as string | null,
  };
}
