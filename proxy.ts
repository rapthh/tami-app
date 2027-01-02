import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { redirectFor } from "./lib/auth-logic.ts";
import { inviteStep } from "./lib/members.ts";
import { supabaseEnv } from "./lib/supabase/env";

/** Kode undangan yang menunggu login. */
const INVITE_COOKIE = "tami_undangan";

/** Jalan sebelum setiap halaman: memperbarui sesi di cookie, lalu mengalihkan sesuai status login. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let loggedIn = false;

  if (supabaseEnv) {
    const supabase = createServerClient(supabaseEnv.url, supabaseEnv.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, headers) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    loggedIn = Boolean(data?.claims);
  }

  // Prefetch tidak boleh menghabiskan kodenya, jadi hanya untuk halaman yang benar-benar dibuka.
  const opened = (request.headers.get("sec-fetch-dest") ?? "document") === "document";
  const invite = opened ? inviteStep(request.nextUrl.pathname, loggedIn, request.nextUrl.searchParams.get("gabung"), request.cookies.get(INVITE_COOKIE)?.value) : null;
  const target = invite && "open" in invite ? invite.open : redirectFor(request.nextUrl.pathname, loggedIn);
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Sesi yang baru diperbarui atau dihapus harus ikut terkirim, dan tidak boleh disimpan CDN.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  if (invite && "open" in invite) redirect.cookies.delete(INVITE_COOKIE);
  else if (invite) redirect.cookies.set(INVITE_COOKIE, invite.save, { path: "/", maxAge: 60 * 60, sameSite: "lax", httpOnly: true, secure: request.nextUrl.protocol === "https:" });
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|icon-192.png|icon-512.png).*)"] };
