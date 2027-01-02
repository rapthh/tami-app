import assert from "node:assert/strict";
import { test } from "node:test";
import { ownsSpace, type Space } from "./spaces.ts";

test("space yang tampil harus masih milik user; selain itu ditolak, tidak jatuh ke Personal", () => {
  const spaces: Space[] = [{ id: "a", kind: "personal", name: "Personal" }, { id: "b", kind: "couple", name: "Rumah" }];
  assert.ok(ownsSpace(spaces, "b"));
  for (const id of ["c", "", undefined, null, {}]) assert.equal(ownsSpace(spaces, id), false);
});
