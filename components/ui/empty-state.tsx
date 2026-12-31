import { Badge } from "./badge";
import { Card } from "./card";
import { focusOnMount } from "./focus";
import { Icon, type IconName } from "./icon";

type Props = {
  icon?: IconName;
  title: string;
  description: string;
  badge?: string;
  /** Satu tombol saja, dan hanya kalau aksinya benar-benar jalan. */
  action?: React.ReactNode;
  error?: boolean;
  /** Fokus ke judul saat muncul, untuk hasil dari aksi user. */
  focusTitle?: boolean;
};

export function EmptyState({ icon = "error", title, description, badge, action, error, focusTitle }: Props) {
  return (
    <Card padding="p-8" className="items-center text-center">
      <div
        className={`flex size-16 items-center justify-center rounded-full bg-lavender ${error ? "text-expense-strong" : "text-ink"}`}
      >
        <Icon name={error ? "error" : icon} size={32} />
      </div>
      <h2
        ref={focusTitle ? focusOnMount : undefined}
        tabIndex={focusTitle ? -1 : undefined}
        className="font-display text-base font-semibold"
      >
        {title}
      </h2>
      <p className="max-w-70 text-sm text-muted wrap-anywhere">{description}</p>
      {badge && <Badge>{badge}</Badge>}
      {action}
    </Card>
  );
}
