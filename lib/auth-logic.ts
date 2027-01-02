// Logika murni akun (tanpa DOM dan Supabase) supaya bisa dites dengan `node --test`. Teks dari DESIGN.md bagian 7.

const GUEST_ONLY = ["/masuk", "/daftar", "/mulai"];
/** Boleh dibuka dengan atau tanpa login. /password-baru memeriksa sesi dari link sendiri. */
const OPEN = ["/lupa-password", "/password-baru"];

/**
 * Tujuan pengalihan, atau null kalau halaman boleh dibuka. Rute baru otomatis terkunci.
 * Tujuannya hanya tiga alamat tetap, tidak pernah dari URL (tidak ada open redirect).
 */
export function redirectFor(pathname: string, loggedIn: boolean): "/" | "/masuk" | "/mulai" | null {
  if (OPEN.includes(pathname)) return null;
  if (GUEST_ONLY.includes(pathname)) return loggedIn ? "/" : null;
  if (loggedIn) return null;
  // Alamat utama menampilkan halaman depan; tautan ke dalam aplikasi langsung ke Masuk.
  return pathname === "/" ? "/mulai" : "/masuk";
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
  // Sama dengan server: minimal per karakter, maksimal per byte (bcrypt berhenti di 72 byte).
  if ([...value].length < 8) return "Tambahin lagi, minimal 8 karakter.";
  if (new TextEncoder().encode(value).length > 72) {
    return "Kepanjangan. Maksimal 72 huruf biasa; huruf beraksen dan emoji dihitung lebih.";
  }
}

/**
 * ID pemilik sesi (`sub` di access token) dari `document.cookie`; null kalau tidak ada atau tidak terbaca.
 * Dibaca langsung, bukan lewat getSession(), karena harus selesai sebelum layar digambar.
 * Format @supabase/ssr: "base64-" + JSON sesi (base64url), bisa dipotong jadi nama.0, nama.1, dan seterusnya.
 */
export function sessionOwner(cookies: string, name: string): string | null {
  const jar = new Map(cookies.split("; ").map((c) => [c.slice(0, c.indexOf("=")), c.slice(c.indexOf("=") + 1)]));
  let value = jar.get(name) ?? "";
  if (!value) for (let i = 0; jar.has(`${name}.${i}`); i++) value += jar.get(`${name}.${i}`);
  const decode = (text: string) => JSON.parse(atob(text.replace(/-/g, "+").replace(/_/g, "/")));
  try {
    return decode(decode(value.replace(/^base64-/, "")).access_token.split(".")[1]).sub ?? null;
  } catch {
    return null;
  }
}

/** Sesi dibuat dari link reset password? `amr` = cara masuk di access token. */
export const fromRecovery = (amr: unknown) =>
  Array.isArray(amr) && amr.some((entry) => entry === "recovery" || entry?.method === "recovery");

/** Sesudah signOut gagal: true hanya kalau sesi di perangkat ini pasti sudah hilang. */
export const sessionRemoved = ({ data, error }: { data: { session: unknown }; error: unknown }) =>
  !data.session && !error;

export function checkConfirmation(value: string, password: string) {
  if (!value) return "Ulangi password kamu, ya.";
  if (value !== password) return "Belum sama dengan password di atas.";
}

export type Failure = {
  text: string;
  /** Milik satu field; tanpa ini tampil sebagai pesan form. */
  field?: "email" | "password" | "sekarang" | "baru";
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
  ["email_address_not_authorized", { text: "Email belum bisa dikirim ke alamat itu. Kabari yang ngurus TAMI, ya." }],
  ["email_address_invalid", { text: EMAIL_FORMAT, field: "email" }],
  ["weak_password", { text: "Password-nya gampang ditebak. Coba yang lain.", field: "password" }],
  ["same_password", { text: "Pakai password yang beda dari sebelumnya.", field: "password" }],
  ["current_password_required", { text: "Password yang sekarang dibutuhin. Ganti lewat Profil, atau minta link baru." }],
  ["current_password_mismatch", { text: "Belum cocok. Cek lagi, atau pakai Lupa password.", field: "sekarang" }],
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

type AuthResult = Promise<{ error: { name?: string; code?: string; status?: number } | null }>;

/**
 * Ganti password saat sudah login. Password sekarang diperiksa server lewat masuk ulang: `current_password`
 * saja hanya diperiksa kalau setelan proyeknya menyala. Kalau salah, updateUser tidak pernah dipanggil.
 */
export async function changePassword(
  auth: {
    signInWithPassword(credentials: { email: string; password: string }): AuthResult;
    updateUser(attributes: { password: string; current_password: string }): AuthResult;
  },
  email: string,
  current: string,
  password: string,
): Promise<Failure | undefined> {
  const check = await auth.signInWithPassword({ email, password: current });
  if (check.error) {
    if (check.error.code !== "invalid_credentials") return explainError(check.error);
    return { text: "Belum cocok. Cek lagi, atau pakai Lupa password.", field: "sekarang" };
  }
  const { error } = await auth.updateUser({ password, current_password: current });
  if (error) return explainError(error);
}

/**
 * Simpan nama tampilan, lalu perbarui token (header membaca nama dari token).
 * `synced: false` = nama sudah tersimpan, hanya tokennya yang belum baru.
 */
export async function saveName(
  auth: { updateUser(attributes: { data: { full_name: string } }): AuthResult; refreshSession(): AuthResult },
  name: string,
): Promise<{ failure: Failure } | { synced: boolean }> {
  const { error } = await auth.updateUser({ data: { full_name: name } });
  if (error) return { failure: explainError(error) };
  return { synced: await auth.refreshSession().then((result) => !result.error, () => false) };
}

/**
 * Minta ganti email. Password diperiksa server dulu (sama seperti ganti password). Emailnya baru berganti
 * sesudah link di email diklik.
 */
export async function changeEmail(
  auth: {
    signInWithPassword(credentials: { email: string; password: string }): AuthResult;
    updateUser(attributes: { email: string }, options: { emailRedirectTo: string }): AuthResult;
  },
  email: string,
  password: string,
  next: string,
  emailRedirectTo: string,
): Promise<Failure | undefined> {
  if (next.toLowerCase() === email.toLowerCase()) return { text: "Itu email yang sekarang.", field: "baru" };
  const check = await auth.signInWithPassword({ email, password });
  if (check.error) {
    if (check.error.code !== "invalid_credentials") return explainError(check.error);
    return { text: "Belum cocok. Cek lagi password-nya.", field: "sekarang" };
  }
  const { error } = await auth.updateUser({ email: next }, { emailRedirectTo });
  if (error) return explainError(error);
}
