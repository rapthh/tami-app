import assert from "node:assert/strict";
import { test } from "node:test";
import { freeBalance, goalStatus, monthlyNeed, parseEntryInput, parseGoalInput, percent, type Goal } from "./goals.ts";

const goal: Goal = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Laptop",
  target: 1_000_000,
  start_date: "2026-01-01",
  target_date: "2026-12-31",
  created_at: "",
  archived_at: null,
  total: 500_000,
};

test("status, persen, dan kebutuhan per bulan", () => {
  assert.equal(goalStatus(goal, "2026-03-01"), "Sesuai rencana");
  assert.equal(goalStatus(goal, "2026-11-01"), "Aktif");
  assert.equal(goalStatus(goal, "2027-01-01"), "Lewat target");
  assert.equal(goalStatus({ ...goal, total: 1_000_000 }, "2027-01-01"), "Tercapai");
  assert.equal(percent({ total: 2, target: 3 }), 66);
  assert.equal(percent({ total: 5, target: 3 }), 100);
  assert.deepEqual(monthlyNeed(goal, "2026-10-01"), { months: 3, amount: 166_667 });
});

test("saldo bebas mengabaikan goal arsip dan boleh minus", () => {
  assert.equal(freeBalance(600_000, [goal, { ...goal, archived_at: "x" }]), 100_000);
  assert.equal(freeBalance(100_000, [goal]), -400_000);
});

test("server menolak goal dan kontribusi yang tidak sah", () => {
  assert.ok(parseGoalInput(goal));
  assert.equal(parseGoalInput({ ...goal, target: 0 }), null);
  assert.equal(parseGoalInput({ ...goal, target_date: "2025-01-01" }), null);
  const entry = { id: goal.id, goal_id: goal.id, amount: 1, date: "2026-01-01", note: "" };
  assert.ok(parseEntryInput(entry));
  assert.equal(parseEntryInput({ ...entry, amount: 1.5 }), null);
});
