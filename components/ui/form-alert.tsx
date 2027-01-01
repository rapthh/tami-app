"use client";

import { focusOnMount } from "./focus";
import { Icon } from "./icon";

/** Error yang bukan milik satu field. Difokus saat muncul, jadi ikut tergulir ke tampilan. */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div ref={focusOnMount} role="alert" tabIndex={-1} className="flex gap-2 rounded-card bg-lavender p-4 text-sm text-ink">
      <span className="flex h-5 shrink-0 items-center text-expense-strong">
        <Icon name="error" size={16} />
      </span>
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  );
}
