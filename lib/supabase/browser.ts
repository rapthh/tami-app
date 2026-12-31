import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/** Panggil di event handler atau effect saja. Form akun tidak tampil kalau env kosong (lihat app/(auth)/layout.tsx). */
export const browserAuth = () => createBrowserClient(supabaseEnv!.url, supabaseEnv!.key).auth;
