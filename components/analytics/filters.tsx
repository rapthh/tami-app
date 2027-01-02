"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { monthLabel } from "@/lib/transactions";
import { Select } from "../ui/select";

type Props = { month: string; months: string[]; account: string; accounts: { id: string; name: string }[]; view?: string };

/** Pilih bulan dan akun; pilihannya disimpan di URL. */
export function Filters({ month, months, account, accounts, view }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (bulan: string, akun: string) =>
    start(() => router.push(`/lainnya/analytics?bulan=${bulan}${akun ? `&akun=${akun}` : ""}${view ? `&tampil=${view}` : ""}`, { scroll: false }));

  return (
    <div aria-busy={pending || undefined} className={`grid gap-2 sm:grid-cols-2 lg:w-112 ${pending ? "opacity-45" : ""}`}>
      <Select label="Bulan" value={month} onChange={(event) => go(event.target.value, account)}>
        {months.map((option) => (
          <option key={option} value={option}>
            {monthLabel(option)}
          </option>
        ))}
      </Select>
      <Select label="Akun" value={account} onChange={(event) => go(month, event.target.value)}>
        <option value="">Semua akun</option>
        {accounts.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
