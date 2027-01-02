// Logika murni space (tanpa DOM dan Supabase).
export type SpaceKind = "personal" | "couple" | "group";
export type Space = { id: string; kind: SpaceKind; name: string };

/** Di database tetap "couple"; di layar "Shared" seperti desain. */
export const SPACE_KINDS: Record<SpaceKind, string> = { personal: "Personal", couple: "Shared", group: "Group" };

/** Id kiriman layar masih space milik user? */
export const ownsSpace = (spaces: readonly Space[], id: unknown): id is string => spaces.some((space) => space.id === id);

export const checkSpaceName = (value: string) => {
  const name = value.trim();
  if (!name) return "Kasih nama space-nya dulu, ya.";
  if ([...name].length > 40) return "Kepanjangan, maksimal 40 karakter.";
};
