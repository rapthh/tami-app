import assert from "node:assert/strict";
import { test } from "node:test";
import { doneThisPeriod, parseSavingsInput, period, recentPeriods, type Savings } from "./savings.ts";

const id = "00000000-0000-4000-8000-000000000001";
const base: Savings = { id, name: "Harian", frequency: "weekly", amount: 10, start_date: "2027-01-01", archived_at: null, accountIds: [id] };

test("periode mingguan mulai Senin; cek sudah nabung", () => {
  assert.equal(period("2027-01-03", "weekly"), "2026-12-28");
  assert.equal(period("2027-01-04", "weekly"), "2027-01-04");
  const deposits = [{ id, savings_id: id, from_account_id: id, to_account_id: id, amount: 10, date: "2026-12-29" }];
  assert.ok(doneThisPeriod(base, deposits, "2027-01-03"));
  assert.ok(!doneThisPeriod(base, deposits, "2027-01-04"));
});

test("periode terakhir tidak mundur sebelum jadwal mulai", () => {
  assert.deepEqual(recentPeriods("daily", "2026-12-31", "2027-01-02"), ["2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(recentPeriods("weekly", "2026-01-01", "2027-01-04", 2), ["2026-12-28", "2027-01-04"]);
  assert.deepEqual(recentPeriods("monthly", "2026-12-15", "2027-03-31"), ["2026-12", "2027-01", "2027-02", "2027-03"]);
  assert.deepEqual(recentPeriods("daily", "2027-02-01", "2027-01-02"), []);
});

test("server menolak tabungan yang tidak sah", () => {
  assert.ok(parseSavingsInput(base));
  assert.ok(parseSavingsInput({ ...base, frequency: null, amount: null }));
  assert.equal(parseSavingsInput({ ...base, accountIds: [] }), null);
  assert.equal(parseSavingsInput({ ...base, amount: 0 }), null);
  assert.equal(parseSavingsInput({ ...base, frequency: "yearly" }), null);
});
