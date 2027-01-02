import { createChunks, stringToBase64URL } from "@supabase/ssr";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeEmail,
  changePassword,
  checkConfirmation,
  checkCurrentPassword,
  checkEmail,
  checkName,
  checkNewPassword,
  explainError,
  fromRecovery,
  redirectFor,
  saveName,
  sessionOwner,
  sessionRemoved,
} from "./auth-logic.ts";

test("belum login: / ke /mulai, halaman lain yang terkunci ke /masuk", () => {
  assert.equal(redirectFor("/", false), "/mulai");
  for (const path of ["/transaksi", "/jadwal", "/goals", "/lainnya", "/lainnya/profil", "/komponen", "/rute-baru", "/masuk/lain", "/masukan", "/mulai/lain", "//evil.com"]) {
    assert.equal(redirectFor(path, false), "/masuk", path);
  }
  for (const path of ["/masuk", "/daftar", "/mulai", "/lupa-password", "/password-baru"]) {
    assert.equal(redirectFor(path, false), null, path);
  }
});

test("sudah login: masuk dan daftar dialihkan ke Beranda; lupa dan password baru tetap terbuka", () => {
  for (const path of ["/masuk", "/daftar", "/mulai"]) assert.equal(redirectFor(path, true), "/", path);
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

// Auth tiruan: `errors` menentukan langkah mana yang gagal; `calls` mencatat urutan panggilan.
function fakeAuth(errors: { signIn?: string; update?: string; refresh?: string } = {}) {
  const calls: unknown[][] = [];
  const step = (name: string, code: string | undefined) => async (input?: unknown) => {
    calls.push([name, input]);
    return { error: code ? { code } : null };
  };
  return {
    calls,
    signInWithPassword: step("signIn", errors.signIn),
    updateUser: step("update", errors.update),
    refreshSession: step("refresh", errors.refresh),
  };
}

test("ganti password: password sekarang diperiksa dulu; kalau salah, tidak diganti", async () => {
  const change = (auth: ReturnType<typeof fakeAuth>) => changePassword(auth, "a@b.co", "lama-sekali", "baru-sekali");

  const wrong = fakeAuth({ signIn: "invalid_credentials" });
  assert.equal((await change(wrong))?.field, "sekarang");
  assert.deepEqual(wrong.calls.map(([name]) => name), ["signIn"]);

  const limited = fakeAuth({ signIn: "over_request_rate_limit" });
  assert.match((await change(limited))!.text, /Kebanyakan nyoba/);
  assert.equal(limited.calls.length, 1);

  const right = fakeAuth();
  assert.equal(await change(right), undefined);
  assert.deepEqual(right.calls, [
    ["signIn", { email: "a@b.co", password: "lama-sekali" }],
    ["update", { password: "baru-sekali", current_password: "lama-sekali" }],
  ]);

  assert.equal((await change(fakeAuth({ update: "same_password" })))?.field, "password");
});

test("ubah nama: gagal memperbarui token bukan berarti gagal simpan", async () => {
  const ok = fakeAuth();
  assert.deepEqual(await saveName(ok, "Uji"), { synced: true });
  assert.deepEqual(ok.calls[0], ["update", { data: { full_name: "Uji" } }]);

  assert.deepEqual(await saveName(fakeAuth({ refresh: "unexpected_failure" }), "Uji"), { synced: false });

  const failed = fakeAuth({ update: "session_not_found" });
  const result = await saveName(failed, "Uji");
  assert.ok("failure" in result && result.failure.reason === "session");
  assert.equal(failed.calls.length, 1);
});

test("ganti email: password diperiksa dulu; email sama atau password salah tidak mengirim apa-apa", async () => {
  const sent: string[] = [];
  const auth = (code?: string) => ({
    signInWithPassword: async () => ({ error: code ? { code } : null }),
    updateUser: async ({ email }: { email: string }) => (sent.push(email), { error: null }),
  });
  assert.equal((await changeEmail(auth(), "a@x.id", "p", "A@X.id", "u"))?.field, "baru");
  assert.equal((await changeEmail(auth("invalid_credentials"), "a@x.id", "p", "b@x.id", "u"))?.field, "sekarang");
  assert.deepEqual(sent, []);
  assert.equal(await changeEmail(auth(), "a@x.id", "p", "b@x.id", "u"), undefined);
  assert.deepEqual(sent, ["b@x.id"]);
});

test("password baru tanpa password lama hanya untuk sesi dari link reset", () => {
  assert.ok(fromRecovery([{ method: "recovery", timestamp: 1 }]));
  assert.ok(fromRecovery(["recovery"]));
  for (const amr of [[{ method: "password", timestamp: 1 }], [{ method: "otp" }], [null], [], "recovery", undefined]) assert.equal(fromRecovery(amr), false);
  assert.equal(explainError({ code: "current_password_mismatch" }).field, "sekarang");
  assert.match(explainError({ code: "current_password_required" }).text, /Profil/);
});
