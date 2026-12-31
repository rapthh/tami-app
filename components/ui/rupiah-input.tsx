"use client";

import { editRupiah, pastedDigits } from "@/lib/accounts";
import { Input } from "./input";

type Props = Omit<React.ComponentProps<typeof Input>, "value" | "type" | "prefix" | "icon"> & {
  /** Teks bertitik, misalnya "1.500.000". */
  value: string;
  onValueChange: (value: string) => void;
};

/** Isian Rupiah (DESIGN.md 10.5): titik ribuan muncul selagi mengetik. */
export function RupiahInput({ value, onValueChange, onChange, className = "", ...props }: Props) {
  return (
    <Input
      {...props}
      prefix="Rp"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      value={value}
      className={`tabular-nums ${className}`}
      onChange={(event) => {
        const input = event.currentTarget;
        const caret = input.selectionStart ?? input.value.length;
        const next = editRupiah(value, input.value, caret, (event.nativeEvent as InputEvent).inputType);
        input.value = next.text;
        input.setSelectionRange(next.caret, next.caret);
        onValueChange(next.text);
        onChange?.(event);
      }}
      onPaste={(event) => {
        event.preventDefault();
        const input = event.currentTarget;
        const pasted = pastedDigits(event.clipboardData.getData("text"));
        if (!pasted || input.readOnly) return;
        input.setRangeText(pasted, input.selectionStart!, input.selectionEnd!, "end");
        // Lewat event input supaya jalurnya sama dengan mengetik (onChange di atas).
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }}
    />
  );
}
