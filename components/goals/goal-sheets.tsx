"use client";

import { useId, useState } from "react";
import { activeAccounts, groupDigits, parseRupiah, randomId, type Account } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import {
  checkGoalName,
  checkStartDate,
  checkTarget,
  checkTargetDate,
  goalStatus,
  monthlyNeed,
  percent,
  type Goal,
  type GoalEntry,
} from "@/lib/goals";
import { addGoalEntry, saveGoal, setGoalArchived } from "@/lib/goals-actions";
import type { Savings } from "@/lib/savings";
import { saveDeposit } from "@/lib/savings-actions";
import { checkAmount, checkDate, checkNote, dateString, longDate } from "@/lib/transactions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { AccountPair } from "../savings/savings-sheets";
import { useSpaceId } from "../space-scope";
import { Button } from "../ui/button";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { Select } from "../ui/select";
import { EntryList } from "./entry-list";

const NOT_ENOUGH = "Tabungan Bebas-nya nggak cukup. Kecilin nominalnya, atau catat pemasukan dulu.";
const INACTIVE = "Goal ini udah diarsipkan. Tutup, lalu cek lagi daftarnya.";
const MESSAGES = {
  kurang: NOT_ENOUGH,
  inactive: INACTIVE,
  lebih: "Yang ditandai bakal lebih besar dari saldo akun tujuannya. Kecilin nominalnya.",
  terpakai: "Tabungan itu udah disambung ke goal lain. Pilih yang lain.",
};

type Sheet = { open: boolean; onClose: () => void; onClosed: () => void };

/** Bar progres goal; angkanya juga tertulis di sebelahnya. */
export function Progress({ value }: { value: number }) {
  return (
    <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-lavender">
      <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
    </div>
  );
}

/** Pilihan sumber dan tujuan. Tabungan yang disambung membatasi tujuannya. */
function useRoute(accounts: Account[], savings: Savings | undefined) {
  const active = activeAccounts(accounts);
  const targets = savings ? active.filter((account) => savings.accountIds.includes(account.id)) : active;
  const [pickedFrom, setFrom] = useState("");
  const [pickedTo, setTo] = useState("");
  const to = targets.some((account) => account.id === pickedTo) ? pickedTo : (targets[0]?.id ?? "");
  // Tanpa tabungan: bawaannya akun yang sama (cuma ditandai), supaya uang tidak pindah tanpa sengaja.
  const outside = savings && active.find((account) => !savings.accountIds.includes(account.id));
  const from = pickedFrom || (outside?.id ?? to);
  return { from, to, props: { accounts: active, targets, from, to, onFrom: setFrom, onTo: setTo }, dirty: pickedFrom !== "" || pickedTo !== "" };
}

/** Kontribusi ke goal yang tersambung dicatat sebagai setoran tabungannya. */
const contribute = (
  entry: { id: string; goal_id: string; amount: number; date: string; note: string },
  route: { from: string; to: string },
  savings: Savings | undefined,
) =>
  run(
    () =>
      savings
        ? saveDeposit({ id: entry.id, savings_id: savings.id, from: route.from, to: route.to, amount: entry.amount, date: entry.date, note: entry.note || savings.name })
        : addGoalEntry({ ...entry, from_account_id: route.from, to_account_id: route.to }),
    MESSAGES,
    rejection("simpan"),
  );

const NO_ACCOUNT = "Belum ada akun tujuan yang aktif. Cek My Wallet atau tabungannya dulu, ya.";

type GoalProps = Sheet & {
  /** null = Buat goal. */
  goal: Goal | null;
  entries: GoalEntry[];
  /** Tabungan Bebas saat ini. */
  free: number;
  accounts: Account[];
  savings: Savings[];
  /** Tabungan yang sudah disambung ke goal aktif lain. */
  taken: string[];
  onContribute: () => void;
  onSaved: (message: string, id: string) => void;
  editOnly?: boolean;
};

/** Buat, lihat, ubah, dan arsipkan goal (DESIGN.md 15). Di-mount ulang tiap dibuka. */
export function GoalSheet({ goal, entries, free, accounts, savings, taken, open, onClose, onClosed, onContribute, onSaved, editOnly }: GoalProps) {
  const formId = useId();
  const [id] = useState(() => goal?.id ?? randomId());
  const spaceId = useSpaceId();
  const [entryId] = useState(randomId);
  const [today] = useState(() => dateString(new Date()));
  const [initial] = useState(() => ({
    name: goal?.name ?? "",
    target: goal ? groupDigits(String(goal.target)) : "",
    start: goal?.start_date ?? today,
    end: goal?.target_date ?? "",
    link: goal?.savings_id ?? "",
  }));
  const [name, setName] = useState(initial.name);
  const [target, setTarget] = useState(initial.target);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [first, setFirst] = useState("");
  const [link, setLink] = useState(initial.link);
  const linked = savings.find((item) => item.id === link);
  const choices = savings.filter((item) => item.id === initial.link || (!item.archived_at && !taken.includes(item.id)));
  const route = useRoute(accounts, linked?.archived_at ? undefined : linked);
  const dirty = name !== initial.name || target !== initial.target || start !== initial.start || end !== initial.end || first !== "" || link !== initial.link;

  const { form, field, failure, busy } = useAuthForm(
    {
      nama: ({ nama }) => checkGoalName(nama),
      target: (v) => checkTarget(parseRupiah(v.target)),
      mulai: ({ mulai }) => checkStartDate(mulai),
      selesai: ({ selesai, mulai }) => checkTargetDate(selesai, mulai),
      awal: ({ awal }) => (awal !== undefined && !linked && parseRupiah(awal) > Math.max(0, free) ? NOT_ENOUGH : undefined),
    },
    async ({ nama, target, mulai, selesai }) => {
      if (goal && !dirty) return void onClose();
      const input = { id, name: nama.trim(), target: parseRupiah(target), start_date: mulai, target_date: selesai, savings_id: link || null };
      const error = await run(() => saveGoal(spaceId, goal ? "edit" : "add", input), MESSAGES);
      if (error) return { text: error };
      const amount = goal ? 0 : parseRupiah(first);
      if (amount > 0) {
        const entry = { id: entryId, goal_id: id, amount, date: today, note: "Alokasi awal" };
        const failed = route.to ? await contribute(entry, route, linked) : NO_ACCOUNT;
        if (failed) return { text: `Goalnya udah tersimpan, tapi alokasi awalnya belum. ${failed}` };
      }
      onSaved(goal ? "Goal diubah" : "Goal dibuat", id);
    },
  );

  let detail;
  // Di desktop detailnya sudah halaman sendiri, jadi sheet langsung ke form Ubah.
  if (goal && !editOnly) {
    const status = goalStatus(goal, today);
    const need = monthlyNeed(goal, today);
    const facts: [string, string][] = [
      ["Tanggal mulai", longDate(goal.start_date)],
      ["Tanggal target", longDate(goal.target_date)],
      ["Sisa target", formatRupiah(Math.max(0, goal.target - goal.total))],
    ];
    if (status === "Sesuai rencana" || status === "Aktif") {
      facts.push(["Perlu disisihkan", `${formatRupiah(need.amount)} per bulan, ${need.months} bulan lagi`]);
    }
    const own = entries.filter((entry) => entry.goal_id === goal.id);
    detail = {
      title: goal.name,
      editLabel: "Ubah goal",
      body: (
        <>
          <div className="flex flex-col gap-2 rounded-card bg-bg p-4">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold">
              <span>{status}</span>
              <span className="tabular-nums">{percent(goal)}%</span>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums">{formatRupiah(goal.total)}</p>
            <p className="text-sm text-muted">dari target {formatRupiah(goal.target)}</p>
            <Progress value={percent(goal)} />
          </div>
          <Button variant="secondary" icon="add" fullWidth className="shrink-0" onClick={onContribute}>
            Tambah kontribusi
          </Button>
          {linked && !linked.archived_at && <p className="text-sm text-muted">Tersambung ke tabungan {linked.name}</p>}
          <dl className="flex flex-col divide-y divide-lavender text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 py-2">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="font-display text-base font-semibold">Riwayat kontribusi</h3>
          <EntryList entries={own} accounts={accounts} />
        </>
      ),
    };
  }

  const text = (name: "nama" | "mulai" | "selesai", set: (value: string) => void) => ({
    ...field(name),
    onChange(event: React.ChangeEvent<HTMLInputElement>) {
      set(event.target.value);
      field(name).onChange(event);
    },
  });

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={goal ? "Ubah goal" : "Buat goal"}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={dirty}
      submitLabel={goal ? "Simpan perubahan" : "Simpan goal"}
      detail={detail}
      archive={
        goal
          ? {
              label: "Arsipkan goal",
              title: `Arsipkan ${goal.name}?`,
              body: (
                <p>
                  {goal.savings_id
                    ? "Tabungan yang disambung tetap ada. Kontribusi lain balik jadi Tabungan Bebas, dan goalnya bisa dipulihkan."
                    : "Uang yang disisihkan balik jadi Tabungan Bebas. Saldo akun nggak berubah, dan goalnya bisa dipulihkan."}
                </p>
              ),
              run: async () => {
                const error = await run(() => setGoalArchived(id, true), MESSAGES);
                if (!error) onSaved("Goal diarsipkan", id);
                return error;
              },
            }
          : undefined
      }
    >
      {goal && (
        <div className="flex items-center justify-between gap-2 rounded-tile border border-line/40 bg-blue/50 p-4">
          <div className="min-w-0">
            <p className="text-xs text-muted">Terkumpul saat ini</p>
            <p className="text-sm font-semibold tabular-nums wrap-anywhere">
              {formatRupiah(goal.total)} dari {formatRupiah(goal.target)}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-ink px-2 py-1 text-xs font-bold text-white tabular-nums">{percent(goal)}%</span>
        </div>
      )}
      <Input label="Nama goal" placeholder="Misalnya: Liburan Jepang" autoComplete="off" autoCapitalize="sentences" value={name} {...text("nama", setName)} />
      <RupiahInput label="Target nominal" {...field("target")} value={target} onValueChange={setTarget} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Tanggal mulai" type="date" value={start} {...text("mulai", setStart)} />
        <Input label="Tanggal target" type="date" value={end} {...text("selesai", setEnd)} />
      </div>
      <Select label="Sambung ke tabungan (opsional)" value={link} onChange={(event) => setLink(event.target.value)}>
        <option value="">Nggak disambung</option>
        {choices.map((item) => (
          <option key={item.id} value={item.id}>
            {item.archived_at ? `${item.name} (diarsipkan)` : item.name}
          </option>
        ))}
      </Select>
      {!goal && (
        <RupiahInput
          label="Alokasi awal (opsional)"
          {...field("awal")}
          value={first}
          onValueChange={setFirst}
          hint={`Tabungan Bebas: ${formatRupiah(free)}${parseRupiah(first) > 0 ? ` • Sisa: ${formatRupiah(free - parseRupiah(first))}` : ""}`}
        />
      )}
      {!goal && parseRupiah(first) > 0 && <AccountPair {...route.props} />}
    </FormSheet>
  );
}

type EntryProps = Sheet & {
  goal: Goal;
  free: number;
  accounts: Account[];
  /** Tabungan aktif yang disambung ke goal ini. */
  savings: Savings | undefined;
  onSaved: (message: string, id: string) => void;
};

/** Setor ke sebuah goal: sumber dan tujuan wajib. */
export function EntrySheet({ goal, free, accounts, savings, open, onClose, onClosed, onSaved }: EntryProps) {
  const formId = useId();
  const [id] = useState(randomId);
  const [today] = useState(() => dateString(new Date()));
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const value = parseRupiah(amount);
  const route = useRoute(accounts, savings);

  const { form, field, failure, busy } = useAuthForm(
    {
      nominal: ({ nominal }) => checkAmount(parseRupiah(nominal)) ?? (!savings && parseRupiah(nominal) > Math.max(0, free) ? NOT_ENOUGH : undefined),
      tanggal: ({ tanggal }) => checkDate(tanggal, dateString(new Date())),
      catatan: ({ catatan }) => checkNote(catatan),
    },
    async ({ nominal, tanggal, catatan }) => {
      const entry = { id, goal_id: goal.id, amount: parseRupiah(nominal), date: tanggal, note: catatan.trim() };
      const error = await contribute(entry, route, savings);
      if (error) return { text: error };
      onSaved("Kontribusi disimpan", goal.id);
    },
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title="Tambah kontribusi"
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={amount !== "" || date !== today || note !== "" || route.dirty}
      submitLabel="Simpan kontribusi"
      noFooter={!route.to}
    >
      <div className="flex items-center gap-2 rounded-tile border border-line/40 bg-blue/50 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
          <Icon name="account_balance_wallet" size={16} />
        </span>
        <p className="min-w-0 flex-1 text-xs text-muted">
          Buat <span className="block truncate text-sm font-semibold text-ink">{goal.name}</span>
          {savings && <span className="block truncate">Masuk ke tabungan {savings.name}</span>}
        </p>
        <p className="shrink-0 text-right text-xs text-muted">
          Tabungan Bebas <span className="block font-display text-base font-bold text-ink tabular-nums">{formatRupiah(free)}</span>
        </p>
      </div>
      {route.to ? <AccountPair {...route.props} /> : <FormAlert>{NO_ACCOUNT}</FormAlert>}
      <RupiahInput label="Nominal" {...field("nominal")} value={amount} onValueChange={setAmount} />
      <Input
        label="Tanggal"
        type="date"
        {...field("tanggal")}
        value={date}
        onChange={(event) => {
          setDate(event.target.value);
          field("tanggal").onChange(event);
        }}
      />
      <Input
        label="Catatan (opsional)"
        autoComplete="off"
        autoCapitalize="sentences"
        {...field("catatan")}
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          field("catatan").onChange(event);
        }}
      />
      {value > 0 && (
        <dl className="flex flex-col gap-2 rounded-card border border-line/40 bg-lavender/60 p-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt>Tabungan Bebas nanti</dt>
            <dd className="font-semibold tabular-nums">{formatRupiah(free - value)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Terkumpul nanti</dt>
            <dd className="font-semibold tabular-nums">
              {formatRupiah(goal.total + value)} ({percent({ total: goal.total + value, target: goal.target })}%)
            </dd>
          </div>
          <p className="border-t border-line/40 pt-2 text-xs text-muted">Total saldo tetap. Kontribusi cuma menandai sebagian uang buat goal ini.</p>
        </dl>
      )}
    </FormSheet>
  );
}
