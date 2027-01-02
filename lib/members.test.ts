import assert from "node:assert/strict";
import { test } from "node:test";
import { inviteCode, inviteStep } from "./members.ts";

test("kode undangan: kode saja atau tautan, huruf bebas", () => {
  assert.equal(inviteCode(" 0a1b2c3d4e5f "), "0A1B2C3D4E5F");
  assert.equal(inviteCode("https://x.test/lainnya/spaces?gabung=0A1B2C3D4E5F"), "0A1B2C3D4E5F");
  assert.equal(inviteCode("bukan kode"), "");
  assert.equal(inviteCode("0A1B2C3D4E5"), "");
});

test("undangan sebelum login: kode disimpan, dibuka sesudah masuk; yang tidak sah tidak pernah terbawa", () => {
  const code = "0A1B2C3D4E5F";
  assert.deepEqual(inviteStep("/lainnya/spaces", false, code.toLowerCase(), undefined), { save: code });
  assert.deepEqual(inviteStep("/", true, null, code), { open: `/lainnya/spaces?gabung=${code}` });
  assert.equal(inviteStep("/lainnya/spaces", false, "https://evil.test", undefined), null);
  assert.equal(inviteStep("/", true, null, "//evil.test"), null);
  assert.equal(inviteStep("/transaksi", false, code, undefined), null);
  assert.equal(inviteStep("/goals", true, null, code), null);
  assert.equal(inviteStep("/", false, null, code), null);
});
