"use client";

import { useId, useState } from "react";
import { groupDigits, parseRupiah, randomId } from "@/lib/accounts";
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
import { checkAmount, checkDate, checkNote, dateString, longDate } from "@/lib/transactions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { EntryList } from "./entry-list";

const NOT_ENOUGH = "Tabungan Bebas-nya nggak cukup. Kecilin nominalnya, atau catat pemasukan dulu.";
const INACTIVE = "Goal ini udah diarsipkan. Tutup, lalu cek lagi daftarnya.";
const MESSAGES = { kurang: NOT_ENOUGH, inactive: INACTIVE };

type Sheet = { open: boolean; onClose: () => void; onClosed: () => void };

/** Bar progres goal; angkanya juga tertulis di sebelahnya. */
export function Progress({ value }: { value: number }) {
  return (
    <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-lavender">
      <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
    </div>
  );
}

type GoalProps = Sheet & {
  /** null = Buat goal. */
  goal: Goal | null;
  entries: GoalEntry[];
  /** Tabungan Bebas saat ini. */
  free: number;
  onContribute: () => void;
  onSaved: (message: string, id: string) => void;
  editOnly?: boolean;
};

/** Buat, lihat, ubah, dan arsipkan goal (DESIGN.md 15). Di-mount ulang tiap dibuka. */
export function GoalSheet({ goal, entries, free, open, onClose, onClosed, onContribute, onSaved, editOnly }: GoalProps) {
  const formId = useId();
  const [id] = useState(() => goal?.id ?? randomId());
  const [entryId] = useState(randomId);
  const [today] = useState(() => dateString(new Date()));
  const [initial] = useState(() => ({
    name: goal?.name ?? "",
    target: goal ? groupDigits(String(goal.target)) : "",
    start: goal?.start_date ?? today,
    end: goal?.target_date ?? "",
  }));
  const [name, setName] = useState(initial.name);
  const [target, setTarget] = useState(initial.target);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [first, setFirst] = useState("");
  const dirty = name !== initial.name || target !== initial.target || start !== initial.start || end !== initial.end || first !== "";

  const { form, field, failure, busy } = useAuthForm(
    {
      nama: ({ nama }) => checkGoalName(nama),
      target: (v) => checkTarget(parseRupiah(v.target)),
      mulai: ({ mulai }) => checkStartDate(mulai),
      selesai: ({ selesai, mulai }) => checkTargetDate(selesai, mulai),
      awal: ({ awal }) => (awal !== undefined && parseRupiah(awal) > Math.max(0, free) ? NOT_ENOUGH : undefined),
    },
    async ({ nama, target, mulai, selesai }) => {
      if (goal && !dirty) return void onClose();
      const input = { id, name: nama.trim(), target: parseRupiah(target), start_date: mulai, target_date: selesai };
      const error = await run(() => saveGoal(goal ? "edit" : "add", input), MESSAGES);
      if (error) return { text: error };
      const amount = goal ? 0 : parseRupiah(first);
      if (amount > 0) {
        const entry = { id: entryId, goal_id: id, amount, date: today, note: "Alokasi awal" };
        const failed = await run(() => addGoalEntry(entry), MESSAGES);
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
          <dl className="flex flex-col divide-y divide-lavender text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 py-2">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="font-display text-base font-semibold">Riwayat kontribusi</h3>
          <EntryList entries={own} />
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
              body: <p>Uang yang disisihkan balik jadi Tabungan Bebas. Saldo akun nggak berubah, dan goalnya bisa dipulihkan.</p>,
              run: async () => {
                const error = await run(() => setGoalArchived(id, true), MESSAGES);
                if (!error) onSaved("Goal diarsipkan", id);
                return error;
              },
            }
          : undefined
      }
    >
      <Input label="Nama goal" autoComplete="off" autoCapitalize="sentences" value={name} {...text("nama", setName)} />
      <RupiahInput label="Target nominal" {...field("target")} value={target} onValueChange={setTarget} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Tanggal mulai" type="date" value={start} {...text("mulai", setStart)} />
        <Input label="Tanggal target" type="date" value={end} {...text("selesai", setEnd)} />
      </div>
      {!goal && (
        <RupiahInput
          label="Alokasi awal (opsional)"
          {...field("awal")}
          value={first}
          onValueChange={setFirst}
          hint={`Tabungan Bebas: ${formatRupiah(free)}`}
        />
      )}
    </FormSheet>
  );
}

type EntryProps = Sheet & { goal: Goal; free: number; onSaved: (message: string, id: string) => void };

/** Sisihkan dari Tabungan Bebas ke sebuah goal. */
export function EntrySheet({ goal, free, open, onClose, onClosed, onSaved }: EntryProps) {
  const formId = useId();
  const [id] = useState(randomId);
  const [today] = useState(() => dateString(new Date()));
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const value = parseRupiah(amount);

  const { form, field, failure, busy } = useAuthForm(
    {
      nominal: ({ nominal }) => checkAmount(parseRupiah(nominal)) ?? (parseRupiah(nominal) > Math.max(0, free) ? NOT_ENOUGH : undefined),
      tanggal: ({ tanggal }) => checkDate(tanggal, dateString(new Date())),
      catatan: ({ catatan }) => checkNote(catatan),
    },
    async ({ nominal, tanggal, catatan }) => {
      const entry = { id, goal_id: goal.id, amount: parseRupiah(nominal), date: tanggal, note: catatan.trim() };
      const error = await run(() => addGoalEntry(entry), MESSAGES);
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
      dirty={amount !== "" || date !== today || note !== ""}
      submitLabel="Simpan kontribusi"
    >
      <p className="text-sm text-muted">
        Buat {goal.name}. Diambil dari Tabungan Bebas ({formatRupiah(free)}); saldo akun nggak berubah.
      </p>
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
        <dl className="flex flex-col gap-2 rounded-card bg-blue p-4 text-sm">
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
        </dl>
      )}
    </FormSheet>
  );
}
