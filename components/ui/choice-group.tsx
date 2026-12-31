"use client";

import { Icon, type IconName } from "./icon";

type Props<V extends string> = {
  legend: string;
  name: string;
  options: readonly { value: V; label: string; icon: IconName }[];
  value: V;
  /** Saat menyimpan, abaikan saja di sini: tampilan tetap dan fokus tidak hilang. */
  onChange: (value: V) => void;
};

/** Pilih satu (DESIGN.md 10.5). Radio asli, jadi panah keyboard dan pembaca layar sudah bawaan. */
export function ChoiceGroup<V extends string>({ legend, name, options, value, onChange }: Props<V>) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-sm whitespace-nowrap transition-[background-color,border-color,scale] duration-(--dur-press) ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary active:scale-[0.97] ${
                selected ? "border-primary bg-lavender font-semibold" : "border-control bg-bg hover:border-primary"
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
              <Icon name={option.icon} size={16} filled={selected} />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
