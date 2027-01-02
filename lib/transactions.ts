// Logika murni transaksi dan kategori (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`.
// DESIGN.md bagian 11. Batas yang sama dijaga database (supabase/migrations).
import type { IconName } from "../components/ui/icon";
import { isUuid, KINDS, MAX_BALANCE, type Account } from "./accounts.ts";
import { formatRupiah } from "./format.ts";

export const MIN_DATE = "2000-01-01";
export const MIN_MONTH = "2000-01";

export const TYPES = [
  { value: "income", label: "Pemasukan", icon: "arrow_downward" },
  { value: "expense", label: "Pengeluaran", icon: "arrow_upward" },
  { value: "transfer", label: "Transfer", icon: "swap_horiz" },
] as const satisfies readonly { value: string; label: string; icon: IconName }[];

export type Type = (typeof TYPES)[number]["value"];
export type CategoryKind = Exclude<Type, "transfer">;

export type Category = {
  id: string;
  kind: CategoryKind;
  name: string;
  icon: IconName;
  sort: number;
  created_at: string;
  archived_at: string | null;
};

export type Transaction = {
  id: string;
  kind: Type;
  /** Rupiah bulat, selalu positif. */
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  note: string;
  created_at: string;
  archived_at: string | null;
  /** Penyesuaian saldo: mengubah saldo, tapi bukan pemasukan atau pengeluaran. */
  adjustment: boolean;
};

// ---- Tanggal ----

/** YYYY-MM-DD di zona `timeZone`; kosong = zona perangkat. */
export const dateString = (date: Date, timeZone?: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" }).format(utc(date));
const addDays = (date: string, days: number) => dateString(new Date(utc(date).getTime() + days * 86_400_000), "UTC");

/** "31 Des" */
export const shortDate = (date: string) => format(date, { day: "numeric", month: "short" });
/** "31 Des 2026" */
export const longDate = (date: string) => format(date, { day: "numeric", month: "short", year: "numeric" });
export const dayLabel = (date: string, today: string) =>
  date === today
    ? `Hari ini, ${shortDate(date)}`
    : date === addDays(today, -1)
      ? `Kemarin, ${shortDate(date)}`
      : format(date, { weekday: "short", day: "numeric", month: "short" });

export const monthOf = (date: string) => date.slice(0, 7);
/** "November 2026" */
export const monthLabel = (month: string) => format(`${month}-01`, { month: "long", year: "numeric" });
export function shiftMonth(month: string, by: number) {
  const date = utc(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return dateString(date, "UTC").slice(0, 7);
}
/** Bulan dari URL; kosong atau ngawur = bulan berjalan. `max` = bulan paling akhir yang boleh. */
export const parseMonth = (value: unknown, current: string, max: string) =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= MIN_MONTH && value <= max ? value : current;

// ---- Isian ----

export const checkAmount = (amount: number) =>
  amount < 1 ? "Isi nominalnya dulu, ya." : amount > MAX_BALANCE ? "Kegedean, maksimal Rp99.999.999.999." : undefined;

export function checkDate(date: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Pilih tanggalnya dulu, ya.";
  if (date > today) return "Belum bisa buat tanggal nanti. Paling akhir hari ini.";
  if (date < MIN_DATE) return "Kelamaan. Paling awal 1 Januari 2000.";
}

export function checkToAccount(to: string, from: string) {
  if (!to) return "Pilih akun tujuannya dulu, ya.";
  if (to === from) return "Pilih akun yang beda dari asalnya.";
}

export const checkNote = (value: string) =>
  [...value.trim()].length > 80 ? "Kepanjangan, maksimal 80 karakter." : undefined;

export function checkCategoryName(value: string) {
  const name = value.trim();
  if (!name) return "Kasih nama kategorinya dulu, ya.";
  if ([...name].length > 40) return "Kepanjangan, maksimal 40 karakter.";
}

export type TransactionInput = Pick<
  Transaction,
  "id" | "kind" | "amount" | "date" | "account_id" | "to_account_id" | "category_id" | "note"
>;

/** Pemeriksaan di server: isinya bisa apa saja. `now` hanya untuk tes. null = tolak. */
export function parseTransactionInput(input: unknown, now = new Date()): TransactionInput | null {
  const { id, kind, amount, date, account_id, to_account_id, category_id, note } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || !isUuid(account_id) || !TYPES.some((type) => type.value === kind)) return null;
  if (typeof amount !== "number" || !Number.isInteger(amount) || checkAmount(amount)) return null;
  // Kelonggaran satu hari, sama dengan database. Tanggal yang tidak ada (31 Feb) ditolak.
  if (typeof date !== "string" || checkDate(date, addDays(dateString(now, "UTC"), 1))) return null;
  if (Number.isNaN(utc(date).getTime()) || dateString(utc(date), "UTC") !== date) return null;
  if (typeof note !== "string" || checkNote(note)) return null;
  if (kind === "transfer") {
    if (!isUuid(to_account_id) || to_account_id === account_id || category_id !== null) return null;
  } else {
    if (to_account_id !== null || (category_id !== null && !isUuid(category_id))) return null;
  }
  return {
    id,
    kind: kind as Type,
    amount,
    date,
    account_id,
    to_account_id: to_account_id as string | null,
    category_id: category_id as string | null,
    note: note.trim(),
  };
}

export type CategoryInput = { id: string; kind: CategoryKind; name: string };

export function parseCategoryInput(input: unknown): CategoryInput | null {
  const { id, kind, name } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || (kind !== "income" && kind !== "expense")) return null;
  if (typeof name !== "string" || checkCategoryName(name)) return null;
  return { id, kind, name: name.trim() };
}

// ---- Tampilan ----

/** `+` kalau lebih dari nol, `-` kalau kurang, tanpa tanda kalau Rp0. */
export const formatSigned = (amount: number) => `${amount > 0 ? "+" : ""}${formatRupiah(amount)}`;

const SIGN = { income: 1, expense: -1, transfer: 0 };

export const amountText = ({ kind, amount }: Pick<Transaction, "kind" | "amount">) =>
  kind === "transfer" ? formatRupiah(amount) : formatSigned(SIGN[kind] * amount);

export const AMOUNT_COLOR = { income: "text-income-strong", expense: "text-expense-strong", transfer: "text-ink" };

/** Judul, keterangan, dan ikon baris (DESIGN.md 11.2). `account` dipakai keterangan baris di Beranda. */
export function rowText(transaction: Transaction, accounts: readonly Account[], categories: readonly Category[]) {
  const nameOf = (id: string | null) => accounts.find((account) => account.id === id)?.name ?? "?";
  const { kind, note, account_id, to_account_id, category_id } = transaction;
  if (kind === "transfer") {
    const account = `${nameOf(account_id)} ke ${nameOf(to_account_id)}`;
    return { title: note || "Transfer", description: account, account, icon: "swap_horiz" as IconName, tone: "blue" as const };
  }
  const category = categories.find((item) => item.id === category_id);
  const account = nameOf(account_id);
  if (transaction.adjustment) return { title: "Penyesuaian saldo", description: `${note}, ${account}`, account, icon: "settings" as IconName, tone: "blue" as const };
  return {
    title: note || category?.name || "Tanpa kategori",
    description: note && category ? `${category.name}, ${account}` : account,
    account,
    icon: category?.icon ?? ("category" as IconName),
    tone: "lavender" as const,
  };
}

/** Tanggal terbaru di atas; di hari yang sama, yang terakhir dicatat di atas. */
export const newestFirst = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at);

/** Satu grup per tanggal. `total` null = isinya cuma transfer. */
export function groupByDay(transactions: readonly Transaction[]) {
  const days: { date: string; total: number | null; transactions: Transaction[] }[] = [];
  for (const transaction of [...transactions].sort(newestFirst)) {
    let day = days.at(-1);
    if (day?.date !== transaction.date) days.push((day = { date: transaction.date, total: null, transactions: [] }));
    day.transactions.push(transaction);
    if (transaction.kind !== "transfer" && !transaction.adjustment) day.total = (day.total ?? 0) + SIGN[transaction.kind] * transaction.amount;
  }
  return days;
}

// ---- Pilihan di form ----

/** Akun aktif (urutan jenis lalu yang lama di atas), ditambah yang sudah dipakai transaksi ini walau diarsipkan. */
export const accountChoices = (accounts: readonly Account[], used: readonly (string | null | undefined)[] = []) => {
  const order = (account: Account) => KINDS.findIndex((kind) => kind.value === account.kind);
  return accounts
    .filter((account) => !account.archived_at || used.includes(account.id))
    .sort((a, b) => order(a) - order(b) || a.created_at.localeCompare(b.created_at));
};

export const categoryOrder = (a: Category, b: Category) => a.sort - b.sort || a.created_at.localeCompare(b.created_at);

export const categoryChoices = (categories: readonly Category[], kind: Type, used: readonly (string | null | undefined)[] = []) =>
  categories.filter((c) => c.kind === kind && (!c.archived_at || used.includes(c.id))).sort(categoryOrder);

/** Tombol nominal cepat di form: tiap ditekan menambah nominal. */
export const QUICK_AMOUNTS: Record<Type, readonly number[]> = {
  income: [50_000, 100_000, 500_000, 1_000_000],
  expense: [10_000, 25_000, 50_000, 100_000],
  transfer: [50_000, 100_000, 250_000, 500_000],
};
/** 50000 = "50rb", 1000000 = "1jt". */
export const shortAmount = (amount: number) => (amount >= 1_000_000 ? `${amount / 1_000_000}jt` : `${amount / 1000}rb`);

/** "" / "all" = tidak disaring. `account` cocok dengan akun asal atau tujuan. */
export type Filters = { query: string; kind: Type | "all"; category: string; account: string };
export const NO_FILTERS: Filters = { query: "", kind: "all", category: "", account: "" };

/** Kata cari dicocokkan ke catatan, nama kategori, dan nama akun. */
export function matches(t: Transaction, filters: Filters, accounts: readonly Account[], categories: readonly Category[]) {
  if (filters.kind !== "all" && t.kind !== filters.kind) return false;
  if (filters.category && t.category_id !== filters.category) return false;
  if (filters.account && t.account_id !== filters.account && t.to_account_id !== filters.account) return false;
  const query = filters.query.trim().toLowerCase();
  if (!query) return true;
  const row = rowText(t, accounts, categories);
  const category = categories.find((item) => item.id === t.category_id)?.name ?? "";
  return [t.note, category, row.title, row.account].some((text) => text.toLowerCase().includes(query));
}
