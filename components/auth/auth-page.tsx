import Link from "next/link";
import { Logo } from "../logo";
import { COLUMN, HeaderBackground } from "../page";
import { Mascot } from "./mascot";

/**
 * Header layar akun: merek dan maskot. Di 1024 ke atas jadi panel kiri.
 * H1 di sini hanya tampil (di bawah 1024) kalau isi halaman belum punya H1 sendiri.
 */
export function AuthHeader({ title }: { title: string }) {
  return (
    <header className="on-header relative isolate overflow-x-clip text-white lg:flex lg:min-h-100 lg:flex-col lg:overflow-hidden lg:rounded-card">
      <HeaderBackground />
      <div
        className={`${COLUMN} relative flex h-[calc(288px+env(safe-area-inset-top))] flex-col items-center gap-2 pt-[calc(env(safe-area-inset-top)+16px)] text-center [header:has(~main_h1)_&]:h-[calc(256px+env(safe-area-inset-top))] lg:h-auto! lg:max-w-none lg:flex-1 lg:p-6`}
      >
        <div className="lg:self-start lg:text-left">
          <Logo variant="auth" />
        </div>
        <div className="flex items-center justify-center lg:flex-1">
          <Mascot size="auth" />
        </div>
        <h1 className="font-display text-2xl font-bold [header:has(~main_h1)_&]:hidden lg:hidden">{title}</h1>
      </div>
    </header>
  );
}

/** Kalimat dengan tautan di bawah card. */
export function AuthFooter({ text, href, label }: { text?: string; href: string; label: string }) {
  return (
    <p className="text-center text-sm text-muted">
      {text && `${text} `}
      <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4 hover:text-primary">
        {label}
      </Link>
    </p>
  );
}
