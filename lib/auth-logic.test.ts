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
} from "./auth-logic.ts";

test("belum login: semua halaman selain layar akun dialihkan ke /masuk", () => {
  for (const path of ["/", "/transaksi", "/jadwal", "/goals", "/lainnya", "/komponen", "/rute-baru", "/masuk/lain", "/masukan", "//evil.com"]) {
    assert.equal(redirectFor(path, false), "/masuk", path);
  }
  for (const path of ["/masuk", "/daftar", "/lupa-password", "/password-baru"]) {
    assert.equal(redirectFor(path, false), null, path);
  }
});

test("sudah login: layar akun dialihkan ke Beranda, kecuali password baru", () => {
  for (const path of ["/masuk", "/daftar", "/lupa-password"]) assert.equal(redirectFor(path, true), "/", path);
  for (const path of ["/", "/transaksi", "/password-baru"]) assert.equal(redirectFor(path, true), null, path);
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
