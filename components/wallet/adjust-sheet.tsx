"use client";

import { useId, useState } from "react";
import { groupDigits, parseRupiah, checkBalance, type Account, type Portion } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import type { Space } from "@/lib/spaces";
import { checkDate, checkNote, dateString, formatSigned } from "@/lib/transactions";
import { saveAdjustment } from "@/lib/transactions-actions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { Select } from "../ui/select";

const REASONS = ["Koreksi catatan", "Biaya admin", "Bunga bank"];

type Props = { account: Account & { spaces: Portion[] }; spaces: Space[]; activeId?: string; open: boolean; onClose: () => void };

/** Sesuaikan saldo: isi saldo sebenarnya, selisihnya dicatat sebagai penyesuaian (acuan penyesuaian_saldo). */
export function AdjustSheet({ account, spaces, activeId, open, onClose }: Props) {
  const formId = useId();
  const [spaceId, setSpaceId] = useState(() => (account.spaces.find((item) => item.space_id === activeId) ?? account.spaces[0]).space_id);
  const recorded = account.spaces.find((item) => item.space_id === spaceId)?.balance ?? 0;
  const [target, setTarget] = useState("");
  const [date, setDate] = useState(() => dateString(new Date()));
  const [reason, setReason] = useState("");
  const difference = parseRupiah(target) - recorded;

  const { form, field, failure, busy } = useAuthForm(
    {
      saldo: ({ saldo }) => (saldo === "" ? "Isi saldo sebenarnya dulu, ya." : checkBalance(saldo)),
      tanggal: ({ tanggal }) => checkDate(tanggal, dateString(new Date())),
      alasan: ({ alasan }) => (alasan.trim() ? checkNote(alasan) : "Alasannya wajib diisi, ya."),
    },
    async ({ saldo, tanggal, alasan }) => {
      const input = { accountId: account.id, spaceId, target: parseRupiah(saldo), date: tanggal, reason: alasan.trim() };
      const error = await run(() => saveAdjustment(input), {}, rejection("simpan"));
      if (error) return { text: error };
      onClose();
    },
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={() => {}}
      title={`Sesuaikan saldo ${account.name}`}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={target !== "" || reason !== ""}
      submitLabel="Simpan penyesuaian"
    >
      {account.spaces.length > 1 && (
        <Select label="Bagian space mana" value={spaceId} onChange={(event) => setSpaceId(event.target.value)}>
          {account.spaces.map((item) => (
            <option key={item.space_id} value={item.space_id}>
              {spaces.find((space) => space.id === item.space_id)?.name}
            </option>
          ))}
        </Select>
      )}
      <p className="flex items-center justify-between gap-4 rounded-card bg-bg p-4 text-sm">
        <span className="min-w-0">
          <span className="block text-muted">Saldo tercatat</span>
          <span className="block truncate text-xs text-muted">Di {spaces.find((space) => space.id === spaceId)?.name}</span>
        </span>
        <span className="font-semibold tabular-nums">{formatRupiah(recorded)}</span>
      </p>
      <RupiahInput label="Saldo sebenarnya" {...field("saldo")} value={target} onValueChange={(value) => setTarget(value && groupDigits(value.replace(/\D/g, "")))} />
      {target !== "" && (
        <p className="rounded-card bg-blue p-4 text-sm">
          Selisih <span className={`font-semibold tabular-nums ${difference > 0 ? "text-income-strong" : difference < 0 ? "text-expense-strong" : ""}`}>{formatSigned(difference)}</span>.{" "}
          {difference === 0 ? "Udah pas, nggak ada yang dicatat." : "Dicatat sebagai penyesuaian, nggak dihitung pemasukan atau pengeluaran."}
        </p>
      )}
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
      <div role="group" aria-label="Alasan cepat" className="flex flex-wrap gap-2">
        {/* Mengisi kolom alasan; tetap bisa diketik sendiri. */}
        {REASONS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={reason === item}
            onClick={() => setReason(item)}
            className={`h-11 cursor-pointer rounded-full border px-4 text-xs font-semibold ${reason === item ? "border-ink bg-ink text-white" : "border-line/40 bg-surface hover:bg-lavender"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <Input
        label="Alasan (wajib)"
        autoComplete="off"
        autoCapitalize="sentences"
        {...field("alasan")}
        value={reason}
        onChange={(event) => {
          setReason(event.target.value);
          field("alasan").onChange(event);
        }}
      />
    </FormSheet>
  );
}
