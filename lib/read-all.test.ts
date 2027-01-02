import assert from "node:assert/strict";
import { test } from "node:test";
import { readAll } from "./read-all.ts";

test("semua baris terbaca walau lebih dari 1000; gagal di tengah tidak jadi data terpotong", async () => {
  const all = Array.from({ length: 2300 }, (_, i) => i);
  const page = async (from: number, to: number) => ({ data: all.slice(from, to + 1), error: null, count: all.length });
  assert.deepEqual((await readAll(page)).data, all);
  assert.deepEqual((await readAll(async () => ({ data: [], error: null, count: 0 }))).data, []);
  const failing = async (from: number, to: number) => (from ? { data: null, error: { code: "x" }, count: null } : page(from, to));
  assert.equal((await readAll(failing)).data, null);
});
