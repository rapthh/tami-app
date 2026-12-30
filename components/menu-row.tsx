import { Icon, type IconName } from "./ui/icon";

/** Isi baris menu di Lainnya: ikon, judul, keterangan. */
export function MenuRow({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs font-medium text-muted">{description}</span>
      </span>
    </>
  );
}
