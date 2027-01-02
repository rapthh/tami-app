import assert from "node:assert/strict";
import { test } from "node:test";
import type { Member } from "../../lib/members.ts";
import { rights } from "./rights.ts";

const person = (role: Member["role"], perms: Member["perms"] = [], me = true): Member => ({
  user_id: role, role, perms, name: role, email: "", joined_at: "", me,
});

test("tombol mengikuti izin member, owner boleh semua", () => {
  const plain = rights([person("owner", [], false), person("member")]);
  assert.deepEqual([plain.member, plain.edit, plain.archive, plain.settings, plain.ownerName], [true, false, false, false, "owner"]);
  const editor = rights([person("member", ["tx_edit"])]);
  assert.deepEqual([editor.edit, editor.archive], [true, false]);
  const owner = rights([person("owner")]);
  assert.deepEqual([owner.member, owner.edit, owner.archive, owner.account, owner.settings], [false, true, true, true, true]);
  assert.equal(rights(null).edit, true);
});
