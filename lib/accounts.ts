// Logika murni akun uang (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`. DESIGN.md bagian 10.
// Batas yang sama dijaga database (supabase/migrations).
import type { IconName } from "../components/ui/icon";

export const MAX_BALANCE = 99_999_999_999;

/**
 * Urutan tetap, dipakai di semua tempat (10.2). Warna jenis: `card` latar grup, `tone` lingkaran berwarna,
 * `onCard` lingkaran di atas latar jenis (putih di atas putih diberi garis).
 */
export const KINDS = [
  { value: "bank", label: "Bank / Debit", icon: "account_balance", card: "bg-akun-bank", tone: "akun-bank", onCard: "white", example: "Contoh: BCA" },
  { value: "ewallet", label: "E-wallet", icon: "smartphone", card: "bg-akun-ewallet", tone: "akun-ewallet", onCard: "white", example: "Contoh: GoPay" },
  { value: "cash", label: "Tunai", icon: "payments", card: "bg-akun-tunai", tone: "akun-tunai", onCard: "white-line", example: "Contoh: Dompet harian" },
  { value: "custom", label: "Custom", icon: "category", card: "bg-akun-custom", tone: "akun-custom", onCard: "white", example: "Contoh: Celengan" },
] as const satisfies readonly {
  value: string;
  label: string;
  icon: IconName;
  card: string;
  tone: string;
  onCard: string;
  example: string;
}[];

export type Kind = (typeof KINDS)[number]["value"];

export type Account = {
  id: string;
  kind: Kind;
  name: string;
  /** Rupiah bulat. */
  opening_balance: number;
  /** Saldo sekarang, dihitung database: saldo awal ditambah dan dikurangi transaksi. */
  balance: number;
  archived_at: string | null;
  created_at: string;
  /** Hanya di halaman My Wallet: jatah tiap space. */
  spaces?: Portion[];
  /** false = dompet milik anggota lain: cuma bisa dipakai, tidak bisa diubah. */
  mine?: boolean;
};

/** Bagian sebuah akun di satu space: saldo awalnya (share) dan saldo sekarang. */
export type Portion = { space_id: string; share: number; balance: number; archived_at?: string | null };

export const kindOf = (kind: Kind) => KINDS.find((item) => item.value === kind)!;

export function checkAccountName(value: string) {
  const name = value.trim();
  if (!name) return "Kasih nama akunnya dulu, ya.";
  // [...teks]: dihitung per karakter seperti char_length di database.
  if ([...name].length > 40) return "Kepanjangan, maksimal 40 karakter.";
}

const digitsOf = (text: string) => text.replace(/\D/g, "");
const dropZeros = (digits: string) => digits.replace(/^0+(?=\d)/, "");

/** Kosong = 0. */
export const parseRupiah = (text: string) => Number(digitsOf(text));

export const checkBalance = (value: string) =>
  parseRupiah(value) > MAX_BALANCE ? "Kegedean, maksimal Rp99.999.999.999." : undefined;

/** Titik ribuan dari teks angka, tanpa lewat Number supaya angka kepanjangan tidak berubah diam-diam. */
export const groupDigits = (digits: string) => dropZeros(digits).replace(/\B(?=(\d{3})+$)/g, ".");

/** Teks yang ditempel: akhiran desimal dibuang dulu, baru selain angka. Jangan dipakai saat mengetik. */
export const pastedDigits = (text: string) => digitsOf(text.trim().replace(/[.,]\d{1,2}$/, ""));

/** Isian Rupiah sesudah diketik atau dihapus: teks bertitik, kursor tetap di antara angka yang sama. */
export function editRupiah(previous: string, value: string, caret: number, inputType?: string) {
  let digits = digitsOf(value);
  let before = digitsOf(value.slice(0, caret)).length;
  // Yang terhapus cuma titik: hapus juga angka di sebelahnya, kalau tidak titiknya muncul lagi.
  if (digits === digitsOf(previous) && value.length < previous.length) {
    if (inputType === "deleteContentBackward" && before > 0) {
      before -= 1;
      digits = digits.slice(0, before) + digits.slice(before + 1);
    } else if (inputType === "deleteContentForward") {
      digits = digits.slice(0, before) + digits.slice(before + 1);
    }
  }
  before = Math.max(0, before - (digits.length - dropZeros(digits).length));
  const text = groupDigits(digits);
  let position = 0;
  for (let seen = 0; seen < before; position++) if (text[position] !== ".") seen++;
  return { text, caret: position };
}

/** Akun lama di atas. */
export const activeAccounts = (accounts: readonly Account[]) =>
  accounts.filter((a) => !a.archived_at).sort((a, b) => a.created_at.localeCompare(b.created_at));

/** Yang terakhir diarsipkan di atas. */
export const archivedAccounts = (accounts: readonly Account[]) =>
  accounts.filter((a) => a.archived_at).sort((a, b) => b.archived_at!.localeCompare(a.archived_at!));

export const sumBalance = (accounts: readonly Account[]) => accounts.reduce((sum, a) => sum + a.balance, 0);

/** Total saldo: hanya akun aktif. */
export const totalBalance = (accounts: readonly Account[]) => sumBalance(activeAccounts(accounts));

/** Grup per jenis yang ada isinya. */
export const groupByKind = (accounts: readonly Account[]) =>
  KINDS.map((kind) => ({ ...kind, accounts: accounts.filter((a) => a.kind === kind.value) })).filter(
    (group) => group.accounts.length > 0,
  );

export type Share = { space_id: string; share: number };
export type AccountInput = { id: string; kind: Kind; name: string; shares: Share[] };

/** Id acak berbentuk uuid. Bukan crypto.randomUUID: itu tidak ada di http selain localhost (uji di HP lewat alamat IP). */
export const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** Pemeriksaan di server: isinya bisa apa saja, bukan hanya yang dikirim form. null = tolak. */
export function parseAccountInput(input: unknown): AccountInput | null {
  const { id, kind, name, shares } = (input ?? {}) as Record<string, unknown>;
  if (!isUuid(id) || !KINDS.some((item) => item.value === kind)) return null;
  if (typeof name !== "string" || checkAccountName(name)) return null;
  if (!Array.isArray(shares) || !shares.length) return null;
  const clean: Share[] = [];
  for (const item of shares) {
    const { space_id, share } = (item ?? {}) as Record<string, unknown>;
    if (!isUuid(space_id) || typeof share !== "number" || !Number.isInteger(share) || share < 0) return null;
    if (clean.some((other) => other.space_id === space_id)) return null;
    clean.push({ space_id, share });
  }
  if (clean.reduce((sum, item) => sum + item.share, 0) > MAX_BALANCE) return null;
  return { id, kind: kind as Kind, name: name.trim(), shares: clean };
}
