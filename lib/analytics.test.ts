import assert from "node:assert/strict";
import test from "node:test";
import { byCategory, byMember, counted, totals } from "./analytics.ts";

const row = (kind: "income" | "expense" | "transfer", amount: number, extra = {}) => ({
  kind,
  amount,
  account_id: "a",
  category_id: null as string | null,
  archived_at: null,
  adjustment: false,
  created_by: "u1" as string | null,
  ...extra,
});

test("transfer, penyesuaian, arsip, dan akun lain tidak dihitung", () => {
  const rows = [
    row("income", 100),
    row("expense", 30),
    row("transfer", 500),
    row("income", 7, { adjustment: true }),
    row("expense", 9, { archived_at: "2026-01-01" }),
    row("expense", 5, { account_id: "b" }),
  ];
  assert.deepEqual(totals(counted(rows)), { income: 100, expense: 35, net: 65 });
  assert.deepEqual(totals(counted(rows, "a")), { income: 100, expense: 30, net: 70 });
});

test("kategori: lebih dari 5 digabung, totalnya tetap utuh", () => {
  const rows = [6, 5, 4, 3, 2, 1].map((amount) => row("expense", amount, { category_id: `k${amount}` }));
  const slices = byCategory(rows, [{ id: "k6", name: "Makan" }]);
  assert.deepEqual(slices.map((s) => s.amount), [6, 5, 4, 3, 3]);
  assert.equal(slices[0].name, "Makan");
  assert.equal(slices.at(-1)!.name, "Kategori lain");
  assert.equal(Math.round(slices.reduce((sum, s) => sum + s.percent, 0)), 100);
  assert.deepEqual(byCategory([row("income", 5)], []), []);
});

test("per anggota: urutan ikut daftar anggota, pencatat tak dikenal dipisah", () => {
  const rows = [row("expense", 10), row("income", 50, { created_by: "u2" }), row("expense", 4, { created_by: null })];
  const result = byMember(rows, [{ user_id: "u1" }, { user_id: "u2" }]);
  assert.deepEqual(result.members.map((m) => [m.member.user_id, m.income, m.expense, m.count]), [["u1", 0, 10, 1], ["u2", 50, 0, 1]]);
  assert.deepEqual([result.others.expense, result.others.count], [4, 1]);
});
