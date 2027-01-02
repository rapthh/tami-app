import assert from "node:assert/strict";
import { test } from "node:test";
import { buildNotices } from "./notifications.ts";

const base = { today: "2027-01-10", savings: [], deposits: [], goals: [], entries: [], members: [] };
const member = { user_id: "saya", role: "owner" as const, perms: [], name: "Saya", email: "a@x.test", joined_at: "2027-01-01T00:00:00Z", me: true };

test("jadwal belum disetor muncul sekali per periode; catatan sendiri dan yang lama tidak ikut", () => {
  const savings = [{ id: "s", name: "Harian", frequency: "daily" as const, amount: 10, start_date: "2027-01-01", archived_at: null, accountIds: [] }];
  const entry = { id: "t", kind: "expense" as const, amount: 5, date: "2027-01-09", created_at: "2027-01-09T01:00:00Z", created_by: "dia", note: "", adjustment: false };
  const result = buildNotices({ ...base, savings, members: [member], entries: [entry, { ...entry, id: "u", created_by: "saya" }, { ...entry, id: "v", created_at: "2026-12-01T00:00:00Z" }] });
  assert.deepEqual(result.map((n) => n.id), ["jadwal:s:2027-01-10", "transaksi:t"]);
});

test("goal: tercapai, lewat, dan dekat", () => {
  const goal = { id: "g", name: "Laptop", target: 100, total: 10, linked: 0, savings_id: null, start_date: "2027-01-01", target_date: "2027-01-15", created_at: "", archived_at: null };
  const goals = [goal, { ...goal, id: "h", total: 100 }, { ...goal, id: "i", target_date: "2027-01-01" }, { ...goal, id: "j", target_date: "2027-06-01" }];
  assert.deepEqual(buildNotices({ ...base, goals }).map((n) => n.id), ["goal:g:dekat", "goal:h:tercapai", "goal:i:lewat"]);
});

test("tanggal catatan memakai hari di Jakarta, bukan UTC", () => {
  const entry = { id: "t", kind: "expense" as const, amount: 5, date: "2027-01-10", created_at: "2027-01-09T18:00:00Z", created_by: "dia", note: "", adjustment: false };
  assert.equal(buildNotices({ ...base, members: [member], entries: [entry] })[0].date, "2027-01-10");
});
