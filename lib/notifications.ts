// Notifikasi dihitung dari data yang sudah ada (tanpa DOM dan Supabase); tidak ada yang disimpan di database.
import { formatRupiah } from "./format.ts";
import type { Goal } from "./goals.ts";
import type { Member } from "./members.ts";
import { doneThisPeriod, period, type Deposit, type Savings } from "./savings.ts";
import { dateString } from "./transactions.ts";

export type Notice = {
  id: string;
  group: "finance" | "member";
  title: string;
  body: string;
  /** YYYY-MM-DD */
  date: string;
  href: string;
};

export type OtherEntry = { id: string; kind: "income" | "expense" | "transfer"; amount: number; date: string; created_at: string; created_by: string | null; note: string; adjustment: boolean };

const WINDOW = 14;
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;
const localDate = (time: string) => dateString(new Date(time), "Asia/Jakarta");
const KIND = { income: "pemasukan", expense: "pengeluaran", transfer: "transfer" };

type Input = { today: string; savings: Savings[]; deposits: Deposit[]; goals: Goal[]; entries: OtherEntry[]; members: Member[] };

/** Terbaru di atas. `id` tetap untuk kejadian yang sama, supaya tanda sudah dibaca menempel. */
export function buildNotices({ today, savings, deposits, goals, entries, members }: Input): Notice[] {
  const notices: Notice[] = [];
  for (const item of savings) {
    if (item.archived_at || !item.frequency || item.start_date > today || doneThisPeriod(item, deposits, today)) continue;
    notices.push({
      id: `jadwal:${item.id}:${period(today, item.frequency)}`,
      group: "finance",
      title: `Waktunya nabung: ${item.name}`,
      body: item.amount ? `Belum ada setoran ${formatRupiah(item.amount)} buat periode ini.` : "Belum ada setoran buat periode ini.",
      date: today,
      href: "/jadwal",
    });
  }
  for (const goal of goals) {
    if (goal.archived_at) continue;
    const left = days(today, goal.target_date);
    const state = goal.total >= goal.target ? "tercapai" : left < 0 ? "lewat" : left <= 7 ? "dekat" : null;
    if (!state) continue;
    notices.push({
      id: `goal:${goal.id}:${state}`,
      group: "finance",
      title: state === "tercapai" ? `Goal ${goal.name} tercapai` : state === "lewat" ? `Goal ${goal.name} lewat target` : `${left} hari lagi menuju ${goal.name}`,
      body: `Terkumpul ${formatRupiah(goal.total)} dari ${formatRupiah(goal.target)}.`,
      date: today,
      href: "/goals",
    });
  }
  const me = members.find((member) => member.me)?.user_id;
  const nameOf = (id: string | null) => {
    const member = members.find((item) => item.user_id === id);
    return member ? member.name || member.email : "Anggota lain";
  };
  for (const entry of entries) {
    const date = localDate(entry.created_at);
    if (!entry.created_by || entry.created_by === me || days(date, today) > WINDOW) continue;
    notices.push({
      id: `transaksi:${entry.id}`,
      group: "finance",
      title: entry.adjustment
        ? `${nameOf(entry.created_by)} menyesuaikan saldo ${entry.kind === "income" ? "+" : "-"}${formatRupiah(entry.amount)}`
        : `${nameOf(entry.created_by)} mencatat ${KIND[entry.kind]} ${formatRupiah(entry.amount)}`,
      body: entry.note || "Tanpa catatan.",
      date,
      href: "/transaksi",
    });
  }
  for (const member of members) {
    const date = localDate(member.joined_at);
    if (member.me || member.role === "owner" || days(date, today) > WINDOW) continue;
    notices.push({
      // Tetap tanggal UTC: tanda sudah dibaca yang lama ikut terpakai.
      id: `anggota:${member.user_id}:${member.joined_at.slice(0, 10)}`,
      group: "member",
      title: `${member.name || member.email} gabung`,
      body: "Anggota baru di space ini.",
      date,
      href: "/lainnya/anggota",
    });
  }
  return notices.sort((a, b) => b.date.localeCompare(a.date));
}
