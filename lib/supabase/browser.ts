import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/** Panggil di event handler atau effect saja. Form akun tidak tampil kalau env kosong (lihat AuthPage). */
export const browserAuth = () => createBrowserClient(supabaseEnv!.url, supabaseEnv!.key).auth;
