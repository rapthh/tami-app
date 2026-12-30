const COLUMN = "mx-auto w-full px-4 md:max-w-160 md:px-6 lg:max-w-240 lg:px-8";

export function PageHeader({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <header className="on-header rounded-b-sheet pt-[calc(env(safe-area-inset-top)+24px)] pb-6 text-white">
      <div className={COLUMN}>
        {title ? <h1 className="font-display text-xl font-bold lg:text-2xl">{title}</h1> : children}
      </div>
    </header>
  );
}

export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className={`${COLUMN} flex flex-col gap-4 py-4`}>{children}</div>;
}
