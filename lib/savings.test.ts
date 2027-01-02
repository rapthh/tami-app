import assert from "node:assert/strict";
import { test } from "node:test";
import { doneThisPeriod, parseSavingsInput, period, type Savings } from "./savings.ts";

const id = "00000000-0000-4000-8000-000000000001";
const base: Savings = { id, name: "Harian", frequency: "weekly", amount: 10, start_date: "2027-01-01", archived_at: null, accountIds: [id] };

test("periode mingguan mulai Senin; cek sudah nabung", () => {
  assert.equal(period("2027-01-03", "weekly"), "2026-12-28");
  assert.equal(period("2027-01-04", "weekly"), "2027-01-04");
  const deposits = [{ id, savings_id: id, from_account_id: id, to_account_id: id, amount: 10, date: "2026-12-29" }];
  assert.ok(doneThisPeriod(base, deposits, "2027-01-03"));
  assert.ok(!doneThisPeriod(base, deposits, "2027-01-04"));
});

test("server menolak tabungan yang tidak sah", () => {
  assert.ok(parseSavingsInput(base));
  assert.ok(parseSavingsInput({ ...base, frequency: null, amount: null }));
  assert.equal(parseSavingsInput({ ...base, accountIds: [] }), null);
  assert.equal(parseSavingsInput({ ...base, amount: 0 }), null);
  assert.equal(parseSavingsInput({ ...base, frequency: "yearly" }), null);
});
