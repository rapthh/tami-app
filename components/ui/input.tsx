"use client";

import { useId, useState } from "react";
import { Icon, type IconName } from "./icon";

type Props = React.ComponentProps<"input"> & {
  label: string;
  /** Ikon di dalam field, sebelah kiri. */
  icon?: IconName;
  /** Awalan teks di tempat ikon kiri, misalnya "Rp". */
  prefix?: string;
  hint?: string;
  error?: string;
  /** Dicek saat blur; pesannya hilang begitu isian sudah benar. */
  validate?: (value: string) => string | undefined;
};

export function Input({ label, icon, prefix, hint, error, validate, id, type, className = "", onBlur, onChange, ...props }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-pesan`;
  const [blurError, setBlurError] = useState<string>();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const shownError = error ?? blurError;
  const message = shownError ?? hint;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-semibold">
        {label}
      </label>
      <div className="flex flex-col gap-1">
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">
              <Icon name={icon} />
            </span>
          )}
          {prefix && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-muted">
              {prefix}
            </span>
          )}
          <input
            {...props}
            id={inputId}
            type={visible ? "text" : type}
            aria-invalid={shownError ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            onBlur={(event) => {
              setBlurError(validate?.(event.target.value));
              onBlur?.(event);
            }}
            onChange={(event) => {
              if (blurError && !validate?.(event.target.value)) setBlurError(undefined);
              onChange?.(event);
            }}
            className={`h-12 w-full rounded-full border bg-bg px-4 text-base transition-colors duration-(--dur-press) ease-out placeholder:text-muted focus:bg-white disabled:bg-bg disabled:text-muted disabled:opacity-45 ${
              shownError ? "border-expense" : "border-control enabled:hover:border-primary focus:border-primary"
            } ${icon || prefix ? "pl-12" : ""} ${isPassword ? "pr-12" : ""} ${type === "date" ? "min-w-0 appearance-none" : ""} ${className}`}
          />
          {isPassword && !props.disabled && (
            <button
              type="button"
              aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
              aria-pressed={visible}
              // Fokus tetap di field, supaya validasi blur tidak terpicu.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setVisible(!visible)}
              className="absolute top-0.5 right-0.5 flex size-11 cursor-pointer items-center justify-center rounded-full text-muted transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-lavender focus-visible:-outline-offset-2 active:scale-[0.97] active:bg-lavender"
            >
              <Icon name={visible ? "visibility_off" : "visibility"} />
            </button>
          )}
        </div>
        {message && (
          <p id={messageId} className={`flex items-center gap-1 text-xs wrap-anywhere ${shownError ? "text-expense" : "text-muted"}`}>
            {shownError && <Icon name="error" size={16} />}
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
