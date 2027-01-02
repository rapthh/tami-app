"use client";

import { useState } from "react";
import type { Member } from "@/lib/members";
import { removeMember, renameSpace, transferOwner } from "@/lib/members-actions";
import { checkSpaceName, SPACE_KINDS, type Space } from "@/lib/spaces";
import { useAuthForm } from "../auth/use-auth-form";
import { run } from "../form-sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormAlert } from "../ui/form-alert";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { CardHead } from "./card-head";
import { ConfirmDialog, Consequence } from "./confirm-dialog";

type Props = { space: Space; members: Member[]; canRename: boolean; children?: React.ReactNode };

const badge = "rounded-full bg-blue px-2 py-1 text-xs font-medium";

/** Nama space, serah-terima owner, dan keluar (acuan pengaturan_space). `children`: card di antaranya. */
export function SpaceSettings({ space, members, canRename, children }: Props) {
  const me = members.find((member) => member.me);
  const others = members.filter((member) => !member.me);
  const owner = me?.role === "owner";
  const shared = space.kind !== "personal";
  const [name, setName] = useState(space.name);
  const [saved, setSaved] = useState(false);
  const [target, setTarget] = useState("");
  const [dialog, setDialog] = useState<{ kind: "transfer" | "leave"; open: boolean }>();
  const close = () => setDialog((current) => current && { ...current, open: false });
  const heir = others.find((member) => member.user_id === target) ?? others[0];
  const heirName = heir && (heir.name || heir.email);

  const { form, field, failure, busy: saving } = useAuthForm({ nama: ({ nama }) => checkSpaceName(nama) }, async ({ nama }) => {
    const message = await run(() => renameSpace(space.id, nama.trim()));
    if (message) return { text: message };
    setSaved(true);
  }, true);

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
      <Card className={shared && owner ? "" : "lg:col-span-2"}>
        <CardHead icon="settings" title="Nama space">
          <span className={badge}>
            {SPACE_KINDS[space.kind]} • {space.kind === "couple" ? `${members.length}/2` : `${members.length} anggota`}
          </span>
        </CardHead>
        {canRename ? (
          <form {...form} className="flex flex-col gap-2">
            {failure && <FormAlert>{failure.text}</FormAlert>}
            <Input
              label="Nama"
              hint={shared ? "Kelihatan oleh semua anggota space ini." : undefined}
              autoComplete="off"
              autoCapitalize="words"
              {...field("nama")}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
                field("nama").onChange(event);
              }}
            />
            <Button type="submit" className="self-end" loading={saving}>
              {saved ? "Tersimpan" : "Simpan nama"}
            </Button>
          </form>
        ) : (
          <p className="text-sm">{space.name}. Cuma owner atau yang diizinkan yang bisa ganti.</p>
        )}
      </Card>

      {shared && owner && (
        <Card>
          <CardHead icon="swap_horiz" title="Serahkan kepemilikan">
            <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">Khusus owner</span>
          </CardHead>
          {!heir ? (
            <p className="text-sm text-muted">Belum ada anggota lain.</p>
          ) : (
            <>
              <Select label="Owner baru" value={heir.user_id} onChange={(event) => setTarget(event.target.value)}>
                {others.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.name || member.email}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted">Sesudahnya kamu jadi member biasa.</p>
              <Button variant="secondary" className="self-end" onClick={() => setDialog({ kind: "transfer", open: true })}>
                Serahkan
              </Button>
            </>
          )}
        </Card>
      )}

      {children}

      {shared && (
        <Card className="lg:col-span-2">
          <CardHead icon="logout" title="Keluar dari space">
            <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">Peran: {owner ? "Owner" : "Member"}</span>
          </CardHead>
          <p id="info-keluar" className="rounded-tile bg-bg p-4 text-sm text-muted">
            {owner ? "Owner harus serahkan kepemilikan dulu sebelum bisa keluar." : "Riwayat transaksi tetap ada di space ini. Sisa saldo dompetmu di sini balik ke Personal."}
          </p>
          <Button variant="secondary" icon="logout" disabled={owner} aria-describedby="info-keluar" onClick={() => setDialog({ kind: "leave", open: true })}>
            Keluar dari space
          </Button>
        </Card>
      )}

      {dialog && (
        <ConfirmDialog
          key={dialog.kind}
          open={dialog.open}
          onClose={close}
          title={dialog.kind === "transfer" ? "Serahkan kepemilikan?" : "Keluar dari space?"}
          confirmLabel={dialog.kind === "transfer" ? "Ya, serahkan" : "Ya, keluar"}
          action={() => run(() => (dialog.kind === "transfer" ? transferOwner(space.id, heir.user_id) : removeMember(space.id, me!.user_id)))}
        >
          {dialog.kind === "transfer" ? (
            <Consequence title={`${heirName} jadi owner ${space.name}`}>Kamu jadi member biasa dan nggak bisa membatalkannya sendiri.</Consequence>
          ) : (
            <>
              <Consequence title="Riwayat tetap tersimpan">Transaksimu tetap tercatat di {space.name}. Sisa saldo dompetmu di sini balik ke Personal.</Consequence>
              <Consequence title="Akses ke space berakhir">Kamu nggak bisa lihat data {space.name} lagi, kecuali diundang ulang.</Consequence>
            </>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
