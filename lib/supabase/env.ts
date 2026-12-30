// Ditulis lengkap: Next.js menanam nilai NEXT_PUBLIC_ saat build, jadi tidak bisa dibaca lewat nama dinamis.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null kalau env belum diisi. Pemanggilnya wajib menganggap user belum login. */
export const supabaseEnv = url && key ? { url, key } : null;
