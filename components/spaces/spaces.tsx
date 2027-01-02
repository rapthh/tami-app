"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { randomId } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { checkSpaceName, SPACE_KINDS, type Space, type SpaceKind } from "@/lib/spaces";
import { createSpace, openSpace } from "@/lib/spaces-actions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { Initials } from "../members/card-head";
import { JoinSheet } from "../members/join-space";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ChoiceGroup } from "../ui/choice-group";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";
import { Input } from "../ui/input";

type Item = Space & {
  total: number;
  accounts: number;
  role?: "owner" | "member";
  members: { id: string; name: string; initials: string }[];
};

const NEW_KINDS = [
  { value: "couple", label: "Shared", icon: "group" },
  { value: "group", label: "Group", icon: "family_restroom" },
] as const;

const NEW_KIND_HINTS = { couple: "Tepat 2 orang: pas buat ngatur anggaran berdua.", group: "3 orang atau lebih: buat patungan, keluarga, atau kas bareng." };

const TONE: Record<SpaceKind, "bg-akun-bank" | "bg-akun-ewallet" | "bg-surface"> = {
  personal: "bg-akun-bank",
  couple: "bg-akun-ewallet",
  group: "bg-surface",
};

/** My Spaces (acuan my_spaces): daftar space, pindah, dan buat baru. */
export function Spaces({ spaces, activeId, code }: { spaces: Item[]; activeId: string; code: string }) {
  // Dibuka dari tautan undangan (?gabung=KODE): sheet-nya langsung tampil.
  const [join, setJoin] = useState({ key: 0, open: code !== "" });
  const [sheet, setSheet] = useState<{ key: number; open: boolean; kind: "couple" | "group" }>({ key: 0, open: false, kind: "couple" });
  const create = (kind: "couple" | "group") => setSheet((current) => ({ key: current.key + 1, open: true, kind }));
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<string>();
  const [error, setError] = useState<string>();

  const router = useRouter();
  /** Pindah space; `to`: sekalian buka halaman itu. */
  const open = (id: string, to?: string) => {
    if (pending) return;
    start(async () => {
      setError(undefined);
      setTarget(to ? `${id}-atur` : id);
      const failed = await run(() => openSpace(id));
      setError(failed);
      if (!failed && to) router.push(to);
    });
  };

  return (
    <>
      {error && <FormAlert>{error}</FormAlert>}
      {/* 1024 ke atas: satu kolom per jenis (acuan my_spaces). */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:items-start">
        {(Object.keys(SPACE_KINDS) as SpaceKind[]).map((kind) => {
          const own = spaces.filter((space) => space.kind === kind);
          return (
            <section key={kind} className={`flex-col gap-4 lg:flex ${own.length ? "flex" : "hidden"}`}>
              <h2 className="hidden items-center justify-between gap-2 border-b border-line/40 pb-2 text-sm font-semibold lg:flex">
                {SPACE_KINDS[kind]}
                <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">{own.length} space</span>
              </h2>
              {own.length === 0 && (
                <p className="rounded-card bg-surface p-4 text-center text-sm text-muted">
                  <span className="block font-semibold text-ink">Belum ada space {SPACE_KINDS[kind]}</span>
                  Buat baru, atau gabung pakai kode undangan.
                </p>
              )}
              <ul className="flex flex-col gap-4 empty:hidden">
                {own.map((space) => (
                  <li key={space.id} className="flex">
                    <Card tone={TONE[space.kind]} className={`angkat w-full ${space.id === activeId ? "border-primary" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-semibold">{space.name}</h3>
                          <p className="text-xs text-muted">
                            {SPACE_KINDS[space.kind]}
                            {space.members.length > 0 && ` • ${space.members.length} anggota`} • {space.accounts} akun
                          </p>
                        </div>
                        {space.role && <span className="shrink-0 rounded-full bg-white px-2 py-1 text-xs font-medium">{space.role === "owner" ? "Owner" : "Member"}</span>}
                      </div>
                      <p>
                        <span className="block text-xs text-muted">Total saldo</span>
                        <span className="font-display text-xl font-bold tabular-nums wrap-anywhere">{formatRupiah(space.total)}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 border-t border-line/40 pt-2">
                        <span className="flex min-w-0 flex-1 basis-24 items-center gap-2">
                          <span className="flex shrink-0 -space-x-2">
                            {space.members.slice(0, 3).map((member) => (
                              <Initials key={member.id} text={member.initials} />
                            ))}
                          </span>
                          <span className="truncate text-xs text-muted">
                            {space.members.length > 2 ? `${space.members.length} anggota` : space.members.map((member) => member.name).join(", ")}
                          </span>
                        </span>
                        <Button variant="tertiary" icon="settings" loading={pending && target === `${space.id}-atur`} onClick={() => open(space.id, "/lainnya/pengaturan")}>
                          Atur<span className="sr-only"> {space.name}</span>
                        </Button>
                        {space.id === activeId ? (
                          <p className="flex h-12 items-center gap-1 text-sm font-semibold">
                            <Icon name="check_circle" size={16} />
                            Lagi dibuka
                          </p>
                        ) : (
                          <Button iconRight="arrow_forward" loading={pending && target === space.id} onClick={() => open(space.id)}>
                            Buka<span className="sr-only"> {space.name}</span>
                          </Button>
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
              {kind !== "personal" && (
                <button
                  type="button"
                  onClick={() => create(kind)}
                  className="hidden cursor-pointer items-center justify-center gap-2 rounded-card border-2 border-dashed border-line p-4 text-sm font-semibold transition-[background-color,border-color,scale] duration-(--dur-press) ease-out hover:border-primary hover:bg-lavender active:scale-[0.98] lg:flex"
                >
                  <Icon name="add" />
                  Buat space {SPACE_KINDS[kind]}
                </button>
              )}
            </section>
          );
        })}
      </div>
      <Button icon="add" className="self-start lg:hidden" onClick={() => create("couple")}>
        Buat space
      </Button>
      <Button variant="secondary" className="self-start" onClick={() => setJoin((current) => ({ key: current.key + 1, open: true }))}>
        Gabung pakai kode
      </Button>
      {(join.open || join.key > 0) && <JoinSheet key={join.key} initial={join.key ? "" : code} open={join.open} onClose={() => setJoin((current) => ({ ...current, open: false }))} />}
      {sheet.key > 0 && <SpaceSheet key={sheet.key} initial={sheet.kind} open={sheet.open} onClose={() => setSheet((current) => ({ ...current, open: false }))} />}
    </>
  );
}

function SpaceSheet({ initial, open, onClose }: { initial: "couple" | "group"; open: boolean; onClose: () => void }) {
  const formId = useId();
  const [id] = useState(randomId);
  const [name, setName] = useState("");
  const [kind, setKind] = useState(initial);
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
      <p className="text-xs text-muted">{NEW_KIND_HINTS[kind]}</p>
    </FormSheet>
  );
}
