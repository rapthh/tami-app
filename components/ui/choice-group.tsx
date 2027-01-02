"use client";

import { Icon, type IconName } from "./icon";

type Props<V extends string> = {
  legend: string;
  name: string;
  options: readonly { value: V; label: string; icon: IconName }[];
  value: V;
  /** Tiga kolom: ikon di atas label (DESIGN.md 11.8). */
  columns?: 2 | 3;
  /** Saat menyimpan, abaikan saja di sini: tampilan tetap dan fokus tidak hilang. */
  onChange: (value: V) => void;
};

/** Pilih satu (DESIGN.md 10.5). Radio asli, jadi panah keyboard dan pembaca layar sudah bawaan. */
export function ChoiceGroup<V extends string>({ legend, name, options, value, columns = 2, onChange }: Props<V>) {
  const shape = columns === 3 ? "h-11 px-1 text-xs" : "h-12 gap-2 px-4 text-sm";
  return (
    <fieldset className="min-w-0">
      {/* Tiga pilihan = tab pil seperti desain desktop: tanpa ikon, judulnya hanya untuk pembaca layar. */}
      <legend className={columns === 3 ? "sr-only" : "mb-2 text-sm font-semibold"}>{legend}</legend>
      <div className={`grid ${columns === 3 ? "grid-cols-3 gap-1 rounded-full border border-line/40 bg-white p-1" : "grid-cols-2 gap-2"}`}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative flex ${shape} cursor-pointer items-center justify-center rounded-full border whitespace-nowrap transition-[background-color,border-color,scale] duration-(--dur-press) ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary active:scale-[0.97] ${
                columns === 3
                  ? selected
                    ? "border-ink bg-ink font-semibold text-white"
                    : "border-transparent hover:bg-lavender"
                  : selected
                    ? "border-primary bg-lavender font-semibold"
                    : "border-control bg-bg hover:border-primary"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {columns !== 3 && <Icon name={option.icon} size={16} filled={selected} />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
