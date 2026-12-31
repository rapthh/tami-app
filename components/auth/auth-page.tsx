import { Logo } from "../logo";
import { COLUMN, HeaderBackground } from "../page";

/** Header layar akun: logo, wordmark, H1 (DESIGN.md 7.2). */
export function AuthHeader({ title }: { title: string }) {
  return (
    <header className="on-header relative isolate overflow-x-clip text-white">
      <HeaderBackground />
      <div
        className={`${COLUMN} relative flex h-[calc(228px+env(safe-area-inset-top))] flex-col items-center pt-[calc(env(safe-area-inset-top)+32px)] text-center`}
      >
        <Logo variant="auth" />
        <h1 className="font-display text-2xl font-bold">{title}</h1>
      </div>
    </header>
  );
}

/** Pil tautan di bawah card. */
export function AuthFooter({ text, children }: { text?: string; children: React.ReactNode }) {
  return (
    <p className="flex justify-center">
      <span className="inline-flex h-12 items-center rounded-full border border-line/40 bg-surface text-sm text-muted shadow-card">
        {text && <span className="pl-4">{text}</span>}
        {children}
      </span>
    </p>
  );
}
