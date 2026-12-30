import { Card } from "../ui/card";

/** Card form akun: pengantar, pesan form, field, tombol. */
export function FormCard({ intro, children, ...form }: React.ComponentProps<"form"> & { intro: string }) {
  return (
    <Card className="md:p-8">
      <form {...form} className="flex flex-col gap-4">
        <p className="text-sm text-muted">{intro}</p>
        {children}
      </form>
    </Card>
  );
}
