export function Badge({ children }: { children: React.ReactNode }) {
  return <span className="shrink-0 rounded-full bg-blue px-2 py-1 text-xs font-medium text-ink">{children}</span>;
}
