"use client";

import { useId, useState, useTransition } from "react";
import { randomId } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { checkSpaceName, SPACE_KINDS, type Space, type SpaceKind } from "@/lib/spaces";
import { createSpace, openSpace } from "@/lib/spaces-actions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ChoiceGroup } from "../ui/choice-group";
import { FormAlert } from "../ui/form-alert";
import { Input } from "../ui/input";

type Item = Space & { total: number; accounts: number };

const NEW_KINDS = [
  { value: "couple", label: "Shared", icon: "group" },
  { value: "group", label: "Group", icon: "family_restroom" },
] as const;

const TONE: Record<SpaceKind, "bg-akun-bank" | "bg-akun-ewallet" | "bg-surface"> = {
  personal: "bg-akun-bank",
  couple: "bg-akun-ewallet",
  group: "bg-surface",
};

/** My Spaces (acuan my_spaces): daftar space, pindah, dan buat baru. */
export function Spaces({ spaces, activeId }: { spaces: Item[]; activeId: string }) {
  const [sheet, setSheet] = useState({ key: 0, open: false });
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<string>();
  const [error, setError] = useState<string>();

  const open = (id: string) =>
    start(async () => {
      setError(undefined);
      setTarget(id);
      setError(await run(() => openSpace(id)));
    });

  return (
    <>
      {error && <FormAlert>{error}</FormAlert>}
      <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-3">
        {spaces.map((space) => (
          <li key={space.id} className="flex">
            <Card tone={TONE[space.kind]} className="angkat w-full">
              <p className="flex items-center justify-between gap-2">
                <span className="truncate font-display text-base font-semibold">{space.name}</span>
                <span className="shrink-0 rounded-full bg-white px-2 py-1 text-xs font-medium">{SPACE_KINDS[space.kind]}</span>
              </p>
              <p className="text-xs text-muted">{space.accounts} akun dipakai di sini</p>
              <p className="font-display text-xl font-bold tabular-nums">{formatRupiah(space.total)}</p>
              {space.id === activeId ? (
                <p className="flex h-12 items-center text-sm font-semibold">Lagi dibuka</p>
              ) : (
                <Button className="self-end" loading={pending && target === space.id} onClick={() => !pending && open(space.id)}>
                  Buka
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
      <Button icon="add" className="self-start" onClick={() => setSheet((current) => ({ key: current.key + 1, open: true }))}>
        Buat space
      </Button>
      <p className="text-sm text-muted">Undang anggota belum dibuka; untuk sekarang space baru cuma kelihatan di akun kamu.</p>
      {sheet.key > 0 && <SpaceSheet key={sheet.key} open={sheet.open} onClose={() => setSheet((current) => ({ ...current, open: false }))} />}
    </>
  );
}

function SpaceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const formId = useId();
  const [id] = useState(randomId);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"couple" | "group">("couple");
  const { form, field, failure, busy } = useAuthForm({ nama: ({ nama }) => checkSpaceName(nama) }, async ({ nama }) => {
    const error = await run(() => createSpace({ id, kind, name: nama.trim() }));
    if (error) return { text: error };
    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={() => {}}
      title="Buat space baru"
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={name !== ""}
      submitLabel="Buat space"
    >
      <Input
        label="Nama space"
        placeholder="Misalnya: Rumah Bersama"
        autoComplete="off"
        autoCapitalize="words"
        {...field("nama")}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          field("nama").onChange(event);
        }}
      />
      <ChoiceGroup legend="Jenis space" name="jenis" options={NEW_KINDS} value={kind} onChange={(value) => !busy && setKind(value)} />
    </FormSheet>
  );
}
