import type { Member, Perm } from "../../lib/members.ts";

/**
 * Tombol mana yang ditampilkan. Yang memutuskan tetap database (private.jaga_izin);
 * kalau anggota gagal dibaca, tombol tetap tampil supaya owner tidak kehilangan tombolnya.
 */
export function rights(members: readonly Member[] | null) {
  const me = members?.find((member) => member.me);
  const can = (perm: Perm) => !me || me.role === "owner" || me.perms.includes(perm);
  return {
    member: me?.role === "member",
    ownerName: members?.find((member) => member.role === "owner")?.name ?? "",
    edit: can("tx_edit"),
    archive: can("tx_archive"),
    account: can("acc_add"),
    settings: can("settings"),
  };
}
