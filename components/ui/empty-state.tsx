import { Badge } from "./badge";
import { Card } from "./card";
import { Icon, type IconName } from "./icon";

type Props = {
  icon?: IconName;
  title: string;
  description: string;
  badge?: string;
  /** Satu tombol saja, dan hanya kalau aksinya benar-benar jalan. */
  action?: React.ReactNode;
  error?: boolean;
};

export function EmptyState({ icon = "error", title, description, badge, action, error }: Props) {
  return (
    <Card padding="p-8" className="items-center text-center">
      <div
        className={`flex size-12 items-center justify-center rounded-card bg-lavender ${error ? "text-expense-strong" : "text-ink"}`}
      >
        <Icon name={error ? "error" : icon} />
      </div>
      <h2 className="font-display text-base font-semibold">{title}</h2>
      <p className="max-w-70 text-sm text-muted">{description}</p>
      {badge && <Badge>{badge}</Badge>}
      {action}
    </Card>
  );
}
