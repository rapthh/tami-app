import { createChunks, stringToBase64URL } from "@supabase/ssr";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkConfirmation,
  checkCurrentPassword,
  checkEmail,
  checkName,
  checkNewPassword,
  explainError,
  redirectFor,
  sessionOwner,
  sessionRemoved,
} from "./auth-logic.ts";

test("belum login: semua halaman selain layar akun dialihkan ke /masuk", () => {
  for (const path of ["/", "/transaksi", "/jadwal", "/goals", "/lainnya", "/komponen", "/rute-baru", "/masuk/lain", "/masukan", "//evil.com"]) {
    assert.equal(redirectFor(path, false), "/masuk", path);
  }
  for (const path of ["/masuk", "/daftar", "/lupa-password", "/password-baru"]) {
    assert.equal(redirectFor(path, false), null, path);
  }
});

test("sudah login: masuk dan daftar dialihkan ke Beranda; lupa dan password baru tetap terbuka", () => {
  for (const path of ["/masuk", "/daftar"]) assert.equal(redirectFor(path, true), "/", path);
  for (const path of ["/", "/transaksi", "/lupa-password", "/password-baru"]) {
    assert.equal(redirectFor(path, true), null, path);
  }
});

// Cookie dibuat dengan fungsi library yang sama dengan aslinya, supaya perubahan formatnya ketahuan.
function sessionCookie(sub: string, extra = "") {
  const access_token = `x.${stringToBase64URL(JSON.stringify({ sub }))}.y`;
  const value = `base64-${stringToBase64URL(JSON.stringify({ access_token, user: { name: extra } }))}`;
  return createChunks("sb-abc-auth-token", value).map((c) => `${c.name}=${c.value}`).join("; ");
}

test("pemilik sesi dibaca dari cookie, termasuk yang terpotong", () => {
  const read = (cookies: string) => sessionOwner(cookies, "sb-abc-auth-token");
  assert.equal(read(`lain=1; ${sessionCookie("user-a")}`), "user-a");
  const long = sessionCookie("user-b", "é".repeat(4000));
  assert.match(long, /auth-token\.1=/); // memang terpotong
  assert.equal(read(long), "user-b");
  assert.equal(read(""), null);
  assert.equal(read("sb-abc-auth-token-code-verifier=base64-eyJ9; sb-lain-auth-token=base64-eyJ9"), null);
  assert.equal(read("sb-abc-auth-token=rusak"), null);
});

test("keluar gagal: dianggap sudah keluar hanya kalau sesi lokal benar-benar hilang", () => {
  assert.equal(sessionRemoved({ data: { session: null }, error: null }), true);
  assert.equal(sessionRemoved({ data: { session: {} }, error: null }), false);
  assert.equal(sessionRemoved({ data: { session: null }, error: new Error("gagal memperbarui") }), false);
});

test("isian form", () => {
  assert.ok(checkName("   "));
  assert.equal(checkName(` ${"a".repeat(80)} `), undefined);
  assert.ok(checkName("a".repeat(81)));

  for (const email of ["", "a", "a@b", "@b.c", "a b@c.d", "a@@b.c"]) assert.ok(checkEmail(email), email);
  assert.equal(checkEmail(" a@b.co "), undefined);

  assert.ok(checkCurrentPassword(""));
  assert.equal(checkCurrentPassword("x"), undefined); // password lama boleh pendek
  assert.ok(checkNewPassword("1234567"));
  assert.equal(checkNewPassword("        "), undefined); // tidak di-trim
  assert.equal(checkNewPassword("a".repeat(72)), undefined);
  assert.ok(checkNewPassword("a".repeat(73)));
  assert.equal(checkNewPassword("é".repeat(36)), undefined); // 72 byte
  assert.match(checkNewPassword("é".repeat(37))!, /Kepanjangan/); // 74 byte
  assert.ok(checkNewPassword("😀".repeat(4))); // 8 unit UTF-16, tapi 4 karakter

  assert.ok(checkConfirmation("", ""));
  assert.ok(checkConfirmation("rahasia1", "rahasia1 "));
  assert.equal(checkConfirmation("rahasia1", "rahasia1"), undefined);
});

test("error server diterjemahkan dan tidak pernah bocor mentah", () => {
  assert.match(explainError({ name: "AuthRetryableFetchError", status: 0 }).text, /Cek internet/);
  assert.match(explainError({ name: "AuthRetryableFetchError", status: 503 }).text, /nggak beres di kami/);
  assert.equal(explainError({ code: "user_already_exists" }).reason, "taken");
  assert.equal(explainError({ code: "weak_password" }).field, "password");
  assert.equal(explainError({ name: "AuthSessionMissingError" }).reason, "session");
  const unknown = Object.assign(new Error("database error at 10.0.0.1"), { code: "unexpected_failure" });
  assert.doesNotMatch(explainError(unknown).text, /database/);
});
