import { Logo } from "../logo";
import { COLUMN, HeaderBackground } from "../page";
import { Mascot } from "./mascot";

/** Header layar akun: merek, maskot, H1. Di 1024 ke atas jadi panel kiri tanpa H1 (DESIGN.md 7.2). */
export function AuthHeader({ title }: { title: string }) {
  return (
    <header className="on-header relative isolate overflow-x-clip text-white lg:flex lg:min-h-120 lg:flex-col lg:overflow-hidden lg:rounded-card">
      <HeaderBackground />
      <div
        className={`${COLUMN} relative flex h-[calc(288px+env(safe-area-inset-top))] flex-col items-center gap-2 pt-[calc(env(safe-area-inset-top)+16px)] text-center lg:h-auto lg:max-w-none lg:flex-1 lg:p-6`}
      >
        <div className="lg:self-start lg:text-left">
          <Logo variant="auth" />
        </div>
        <div className="flex items-center justify-center lg:flex-1">
          <Mascot />
        </div>
        <h1 className="font-display text-2xl font-bold lg:hidden">{title}</h1>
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
