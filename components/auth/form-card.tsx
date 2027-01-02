import { Card } from "../ui/card";

/** Card form akun: judul (hanya 1024 ke atas), pengantar, pesan form, field, tombol. */
export function FormCard({ title, intro, children, ...form }: React.ComponentProps<"form"> & { title: string; intro: string }) {
  return (
    <Card padding="p-6">
      <form {...form} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-center lg:text-left">
          <h1 className="hidden font-display text-2xl font-bold lg:block">{title}</h1>
          <p className="text-sm text-muted">{intro}</p>
        </div>
        {children}
      </form>
    </Card>
  );
}
