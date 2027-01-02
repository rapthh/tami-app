import { Icon, type IconName } from "../ui/icon";

/** Kepala card acuan: ikon bulat, judul, keterangan, lencana atau aksi di kanan. */
export function CardHead({ icon, title, description, id, children }: { icon: IconName; title: string; description?: string; id?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lavender">
        <Icon name={icon} size={16} />
      </span>
      <div className="min-w-0 flex-1 basis-32">
        <h2 id={id} tabIndex={id ? -1 : undefined} className="font-display text-base font-semibold">
          {title}
        </h2>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

/** Inisial kecil untuk baris dan tumpukan anggota. Namanya selalu tertulis di dekatnya. */
export function Initials({ text }: { text: string }) {
  return (
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-primary text-xs font-semibold text-white">
      {text}
    </span>
  );
}
