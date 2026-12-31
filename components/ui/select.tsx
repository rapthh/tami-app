"use client";

import { useId } from "react";
import { Icon } from "./icon";

type Props = React.ComponentProps<"select"> & {
  label: string;
  /** Sedang menyimpan: perubahan diabaikan, tampilan tetap (select tidak punya readOnly bawaan). */
  readOnly?: boolean;
  error?: string;
  /** Hiasan di dalam field, sebelah kiri. */
  adornment?: React.ReactNode;
};

/** Pilih dari daftar (DESIGN.md 11.8): <select> asli, jadi pemilihnya bawaan HP. Tampilan sama dengan Input. */
export function Select({ label, error, adornment, readOnly, onChange, children, ...props }: Props) {
  const id = useId();
  const messageId = `${id}-pesan`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="flex flex-col gap-1">
        <div className="relative">
          {adornment && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-2 flex items-center">
              {adornment}
            </span>
          )}
          <select
            {...props}
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? messageId : undefined}
            onChange={(event) => {
              if (!readOnly) onChange?.(event);
            }}
            className={`h-12 w-full cursor-pointer appearance-none truncate rounded-full border bg-bg pr-12 text-base transition-colors duration-(--dur-press) ease-out focus:bg-white ${
              error ? "border-expense" : "border-control hover:border-primary focus:border-primary"
            } ${adornment ? "pl-12" : "pl-4"}`}
          >
            {children}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">
            <Icon name="expand_more" />
          </span>
        </div>
        {error && (
          <p id={messageId} className="flex items-center gap-1 text-xs text-expense">
            <Icon name="error" size={16} />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
