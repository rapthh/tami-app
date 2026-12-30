// Logika murni akun (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`. Teks dari DESIGN.md bagian 7.

const GUEST_ONLY = ["/masuk", "/daftar", "/lupa-password"];

/**
 * Tujuan pengalihan, atau null kalau halaman boleh dibuka. Rute baru otomatis terkunci.
 * Tujuannya hanya dua alamat tetap, tidak pernah dari URL (tidak ada open redirect).
 */
export function redirectFor(pathname: string, loggedIn: boolean): "/" | "/masuk" | null {
  if (pathname === "/password-baru") return null; // halamannya memeriksa sesi dari link sendiri
  if (GUEST_ONLY.includes(pathname)) return loggedIn ? "/" : null;
  return loggedIn ? null : "/masuk";
}

export function checkName(value: string) {
  const name = value.trim();
  if (!name) return "Isi nama kamu dulu, ya.";
  if (name.length > 80) return "Kepanjangan, maksimal 80 karakter.";
}

const EMAIL_FORMAT = "Tulis email lengkap, contoh nama@email.com.";

export function checkEmail(value: string) {
  const email = value.trim();
  if (!email) return "Isi email kamu dulu, ya.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return EMAIL_FORMAT;
}

export const checkCurrentPassword = (value: string) => (value ? undefined : "Isi password kamu dulu, ya.");

export function checkNewPassword(value: string) {
  if (!value) return "Bikin password dulu, ya.";
  if (value.length < 8) return "Tambahin lagi, minimal 8 karakter.";
  if (value.length > 72) return "Kepanjangan, maksimal 72 karakter.";
}

export function checkConfirmation(value: string, password: string) {
  if (!value) return "Ulangi password kamu, ya.";
  if (value !== password) return "Belum sama dengan password di atas.";
}

export type Failure = {
  text: string;
  /** Milik satu field; tanpa ini tampil sebagai pesan form. */
  field?: "email" | "password";
  /** taken: email sudah terdaftar. session: sesi habis, perlu link baru. */
  reason?: "taken" | "session";
};

const UNKNOWN: Failure = { text: "Ada yang nggak beres di kami. Coba lagi sebentar lagi, ya." };
const TAKEN: Failure = { text: "Email ini udah terdaftar.", reason: "taken" };
const SESSION: Failure = { text: "Link-nya udah nggak berlaku", reason: "session" };

const BY_CODE = new Map<string | undefined, Failure>([
  ["invalid_credentials", { text: "Email atau password-nya belum cocok. Cek lagi, atau pakai Lupa password." }],
  ["user_already_exists", TAKEN],
  ["email_exists", TAKEN],
  ["email_address_invalid", { text: EMAIL_FORMAT, field: "email" }],
  ["weak_password", { text: "Password-nya gampang ditebak. Coba yang lain.", field: "password" }],
  ["same_password", { text: "Pakai password yang beda dari sebelumnya.", field: "password" }],
  ["over_request_rate_limit", { text: "Kebanyakan nyoba. Tunggu beberapa menit, lalu coba lagi." }],
  [
    "over_email_send_rate_limit",
    { text: "Email belum bisa dikirim lagi. Tunggu dulu, paling lama sekitar satu jam, lalu coba lagi." },
  ],
  ["session_not_found", SESSION],
  ["session_expired", SESSION],
  ["refresh_token_not_found", SESSION],
  ["refresh_token_already_used", SESSION],
  ["bad_jwt", SESSION],
  ["user_not_found", SESSION],
  ["reauthentication_needed", SESSION], // sesi terlalu lama untuk ganti password; link baru membuat sesi baru
]);

/** Error Supabase jadi teks TAMI. Pesan mentah dari server tidak pernah diteruskan. */
export function explainError(error: { name?: string; code?: string; status?: number }): Failure {
  if (error.name === "AuthSessionMissingError") return SESSION;
  // Status kosong = request tidak sampai. Error 5xx memakai nama yang sama tapi punya status.
  if (error.name === "AuthRetryableFetchError" && !error.status) {
    return { text: "Nggak bisa nyambung. Cek internet kamu, lalu coba lagi." };
  }
  return BY_CODE.get(error.code) ?? UNKNOWN;
}
