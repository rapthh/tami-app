"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { formatRupiah, initials } from "@/lib/format";
import { PERMS, type Member, type Perm } from "@/lib/members";
import { createInvite, removeMember, setPerms } from "@/lib/members-actions";
import { SPACE_KINDS, type Space } from "@/lib/spaces";
import { longDate } from "@/lib/transactions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";
import { CardHead, Initials } from "./card-head";
import { ConfirmDialog, Consequence } from "./confirm-dialog";

const MESSAGES = { full: "Space Shared cuma buat berdua, dan udah penuh.", gone: "Orangnya udah bukan anggota. Muat ulang, ya." };
const nameOf = (member: Member) => member.name || member.email;
const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_6rem_5rem_minmax(0,2fr)] lg:items-center lg:gap-2";
const pill = "rounded-full px-2 py-1 text-xs font-medium";

const RULES = [
  { ok: true, text: "Bisa lihat saldo, ringkasan, dan riwayat" },
  { ok: true, text: "Bisa catat transaksi baru" },
  { ok: false, text: "Ubah atau arsipkan transaksi dan pengaturan perlu izin owner" },
];

/** Anggota space: daftar, undangan, izin, dan keluarkan (acuan anggota). */
export function Members({ space, members, total }: { space: Space; members: Member[]; total: number }) {
  const owner = members.find((member) => member.me)?.role === "owner";
  const full = space.kind === "couple" && members.length >= 2;
  const [editing, setEditing] = useState<{ member: Member; open: boolean }>();
  const [kicking, setKicking] = useState<{ member: Member; open: boolean }>();
  const [inviting, setInviting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<{ code: string; link: string }>();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [copyError, setCopyError] = useState<string>();

  if (space.kind === "personal")
    return (
      <EmptyState
        icon="group"
        title="Space Personal cuma buat kamu"
        description="Buat atau buka space Shared atau Group dulu, baru bisa undang orang."
        action={
          <Link href="/lainnya/spaces" className="flex h-12 items-center rounded-full bg-lavender px-6 text-sm font-semibold hover:bg-blue">
            Ke My Spaces
          </Link>
        }
      />
    );

  async function makeInvite() {
    setError(undefined);
    if (full) return setInviting(true);
    setCopied(false);
    setCopyError(undefined);
    setBusy(true);
    let code = "";
    const failed = await run(async () => {
      const result = await createInvite(space.id);
      if ("result" in result) return result.result;
      code = result.code;
      return "ok";
    }, MESSAGES);
    setBusy(false);
    if (failed) return setError(failed);
    setInvite({ code, link: `${location.origin}/lainnya/spaces?gabung=${code}` });
    setInviting(true);
  }

  return (
    <>
      {error && <FormAlert>{error}</FormAlert>}
      {owner && (
        <div className="flex flex-wrap gap-2 lg:justify-end">
          {invite && !full && (
            <Button variant="tertiary" onClick={() => setInviting(true)}>
              Lihat kode tadi
            </Button>
          )}
          <Button icon="add" loading={busy} onClick={makeInvite}>
            Undang anggota
          </Button>
        </div>
      )}

      <Card>
        <CardHead icon="group" title="Daftar anggota" id="daftar-anggota" description={`Total saldo bersama: ${formatRupiah(total)}`}>
          <span className={`${pill} bg-lavender`}>{members.length} anggota</span>
        </CardHead>
        <div aria-hidden="true" className={`hidden border-b border-lavender pb-2 text-xs font-semibold text-muted uppercase ${COLUMNS}`}>
          <span>Nama</span>
          <span>Email</span>
          <span>Peran</span>
          <span>Status</span>
          <span className="text-right">Aksi</span>
        </div>
        <ul className="flex flex-col divide-y divide-lavender">
          {members.map((member) => (
            <li key={member.user_id} className={`flex flex-wrap items-center gap-2 py-2 transition-colors duration-(--dur-press) ease-out hover:bg-bg ${COLUMNS}`}>
              <div className="flex min-w-0 flex-1 basis-40 items-center gap-2">
                <Initials text={initials(member.name, member.email)} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {nameOf(member)}
                    {member.me && " (kamu)"}
                  </p>
                  <p className="truncate text-xs text-muted lg:hidden">{member.email}</p>
                  <p className="text-xs text-muted">Gabung {longDate(member.joined_at.slice(0, 10))}</p>
                </div>
              </div>
              <span className="hidden truncate text-sm text-muted lg:block">{member.email}</span>
              <span className={`${pill} justify-self-start ${member.role === "owner" ? "bg-lavender" : "bg-blue"}`}>{member.role === "owner" ? "Owner" : "Member"}</span>
              <span className={`${pill} justify-self-start bg-income text-white`}>Aktif</span>
              {owner && member.role === "member" ? (
                <span className="flex flex-wrap justify-end gap-2 max-lg:w-full">
                  <Button variant="secondary" icon="tune" onClick={() => setEditing({ member, open: true })}>
                    Atur izin<span className="sr-only"> {nameOf(member)}</span>
                  </Button>
                  <Button variant="tertiary" icon="person_remove" onClick={() => setKicking({ member, open: true })}>
                    Keluarkan<span className="sr-only"> {nameOf(member)}</span>
                  </Button>
                </span>
              ) : (
                <span className="hidden text-right text-xs text-muted lg:block">{member.role === "owner" ? "Pemilik space" : ""}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="border-t border-lavender pt-2 text-xs text-muted">Cuma owner yang bisa atur izin atau mengeluarkan member.</p>
      </Card>

      <Card>
        <CardHead icon="lock" title="Aturan akses member">
          <span className={`${pill} bg-blue`}>Bawaan member</span>
        </CardHead>
        <ul className="grid gap-2 lg:grid-cols-3">
          {RULES.map((rule) => (
            <li key={rule.text} className="flex items-center gap-2 rounded-tile border border-line/40 bg-bg p-4 text-sm">
              <span className={`flex ${rule.ok ? "text-income" : "text-expense"}`}>
                <Icon name={rule.ok ? "check_circle" : "lock"} size={16} />
              </span>
              {rule.text}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">Total dompet orang lain di luar space ini nggak kelihatan.</p>
      </Card>

      <BottomSheet
        center
        open={inviting}
        onClose={() => setInviting(false)}
        title="Undang anggota"
        footer={
          <div className="flex flex-col gap-2 md:flex-row md:justify-end">
            <Button variant="secondary" onClick={() => setInviting(false)}>
              Tutup
            </Button>
            {!full && invite && (
              <Button onClick={() => navigator.clipboard.writeText(invite.link).then(() => setCopied(true), () => setCopyError("Nggak bisa nyalin otomatis. Salin tautannya manual, ya."))}>
                {copied ? "Tersalin" : "Salin tautan"}
              </Button>
            )}
          </div>
        }
      >
        <p className="text-xs text-muted">
          {space.name} • {SPACE_KINDS[space.kind]}
        </p>
        {full ? (
          <>
            <div className="flex flex-col gap-2 rounded-tile border border-line/40 bg-bg p-4">
              <p className="flex items-center justify-between gap-2 text-sm font-semibold">
                2 dari 2 slot udah terisi
                <span className={`${pill} bg-warning text-white`}>Penuh 2/2</span>
              </p>
              <ul className="flex flex-wrap gap-2">
                {members.map((member) => (
                  <li key={member.user_id} className="flex min-w-0 items-center gap-2 rounded-full border border-line/40 bg-white py-1 pr-4 pl-1 text-xs">
                    <Initials text={initials(member.name, member.email)} />
                    <span className="truncate">
                      {nameOf(member)} • {member.role === "owner" ? "Owner" : "Member"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <Consequence title="Space Shared udah penuh">Maksimal 2 anggota. Keluarkan salah satu dulu, atau buat space Group buat ngajak orang lain.</Consequence>
          </>
        ) : (
          invite && (
            <>
              {copyError && <FormAlert>{copyError}</FormAlert>}
              <div className="flex flex-col gap-1 rounded-card bg-lavender p-4 text-center">
                <p className="text-xs text-muted">Kode undangan</p>
                <p className="font-display text-2xl font-bold tracking-widest wrap-anywhere select-all">{invite.code}</p>
              </div>
              <p className="text-sm wrap-anywhere text-muted select-all">{invite.link}</p>
              <p className="text-xs text-muted">Sekali pakai, berlaku 7 hari. Bikin kode baru berarti kode lama hangus. Kirim cuma ke orangnya.</p>
              <p role="status" className="sr-only">
                {copied ? "Tautan tersalin" : ""}
              </p>
            </>
          )
        )}
      </BottomSheet>

      {kicking && (
        <ConfirmDialog
          key={kicking.member.user_id}
          open={kicking.open}
          title="Keluarkan anggota?"
          confirmLabel="Ya, keluarkan"
          confirmIcon="person_remove"
          action={() => run(() => removeMember(space.id, kicking.member.user_id), MESSAGES)}
          onClose={() => setKicking((current) => current && { ...current, open: false })}
          // Tombol pemicunya sudah hilang bareng barisnya.
          onClosed={() => {
            if (!members.some((member) => member.user_id === kicking.member.user_id)) document.getElementById("daftar-anggota")?.focus();
            setKicking(undefined);
          }}
        >
          <MemberCard member={kicking.member} />
          <Consequence title="Riwayat tetap tersimpan">Semua transaksi dan kontribusinya tetap ada di riwayat {space.name}.</Consequence>
          <Consequence title="Akses ke space dicabut">Dia nggak bisa lihat atau catat apa pun lagi di sini, dan dompetnya nggak bisa dipakai di space ini.</Consequence>
        </ConfirmDialog>
      )}

      {editing && <PermsSheet key={editing.member.user_id} spaceId={space.id} member={editing.member} open={editing.open} onClose={() => setEditing({ ...editing, open: false })} />}
    </>
  );
}

function MemberCard({ member }: { member: Member }) {
  return (
    <div className="flex items-center gap-2 rounded-tile border border-line/40 bg-bg p-4">
      <Initials text={initials(member.name, member.email)} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{nameOf(member)}</p>
        <p className="truncate text-xs text-muted">{member.email} • Member</p>
      </div>
    </div>
  );
}

const SWITCH =
  "relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-control transition-colors duration-(--dur-press) ease-out before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-white before:transition-[translate] before:duration-(--dur-press) checked:bg-primary checked:before:translate-x-5";
const ROW_PERM = "flex min-h-12 items-center justify-between gap-2 px-4 py-2 text-sm";

function PermsSheet({ spaceId, member, open, onClose }: { spaceId: string; member: Member; open: boolean; onClose: () => void }) {
  const formId = useId();
  const [chosen, setChosen] = useState<Perm[]>(member.perms);
  const { form, failure, busy } = useAuthForm({}, async () => {
    const error = await run(() => setPerms(spaceId, member.user_id, chosen), MESSAGES);
    if (error) return { text: error };
    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={() => {}}
      center
      title={`Izin ${nameOf(member)}`}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={[...chosen].sort().join() !== [...member.perms].sort().join()}
      submitLabel="Simpan izin"
    >
      <MemberCard member={member} />
      <fieldset className="flex min-w-0 flex-col divide-y divide-lavender rounded-tile border border-line/40">
        <legend className="sr-only">Izin</legend>
        {["Lihat saldo dan riwayat", "Catat transaksi baru"].map((label) => (
          // Bukan input: tidak bisa diubah, dan fokus sheet jangan jatuh ke sini.
          <p key={label} className={ROW_PERM}>
            {label}
            <span className={`${pill} shrink-0 bg-blue`}>Selalu aktif</span>
          </p>
        ))}
        {PERMS.map((perm) => (
          <label key={perm.value} className={`${ROW_PERM} cursor-pointer hover:bg-bg`}>
            {perm.label}
            <input
              type="checkbox"
              role="switch"
              className={SWITCH}
              checked={chosen.includes(perm.value)}
              onChange={() => setChosen((list) => (list.includes(perm.value) ? list.filter((item) => item !== perm.value) : [...list, perm.value]))}
            />
          </label>
        ))}
      </fieldset>
      <Button variant="tertiary" className="self-start" disabled={chosen.length === 0 || busy} onClick={() => setChosen([])}>
        Cabut semua izin
      </Button>
    </FormSheet>
  );
}
