import { Card } from "../ui/card";

/** Card form akun: ikon (opsional), judul, pengantar, pesan form, field, tombol. */
export function FormCard({ title, intro, icon, children, ...form }: React.ComponentProps<"form"> & { title: string; intro: string; icon?: React.ReactNode }) {
  return (
    <Card padding="p-6" className="lg:p-0">
      <form {...form} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          {icon && <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-lavender text-ink">{icon}</span>}
          <h1 className="font-display text-2xl font-bold text-balance">{title}</h1>
          <p className="text-sm text-pretty text-muted">{intro}</p>
        </div>
        {children}
      </form>
    </Card>
  );
}
