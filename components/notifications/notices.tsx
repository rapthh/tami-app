"use client";

import Link from "next/link";
import { useState } from "react";
import type { Notice } from "@/lib/notifications";
import { longDate } from "@/lib/transactions";
import { Mascot } from "../auth/mascot";
import { Button, ButtonLink } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";
import { lookOf } from "./look";
import { markRead, useRead } from "./read-state";

const FILTERS = [
  ["all", "Semua"],
  ["unread", "Belum dibaca"],
  ["finance", "Aktivitas keuangan"],
  ["member", "Anggota & space"],
] as const;

export function Notices({ notices }: { notices: Notice[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [line, setLine] = useState(0);
  const read = useRead();
  const isNew = (notice: Notice) => read !== null && !read.has(notice.id);
  const matches = (value: typeof filter) => notices.filter((notice) => value === "all" || (value === "unread" ? isNew(notice) : notice.group === value));
  const shown = matches(filter);
  const fresh = matches("unread").length;

  if (notices.length === 0)
    return (
      <Card padding="p-8" className="items-center text-center lg:mx-auto lg:w-full lg:max-w-144">
        <Mascot />
        <p className="rounded-full bg-lavender px-4 py-1 text-xs">Semua tenang di sini! Klik aku kalau mau disapa.</p>
        <h2 className="font-display text-base font-semibold">Belum ada notifikasi</h2>
        <p className="max-w-112 text-sm text-muted">Pengingat nabung, kabar goal, dan aktivitas anggota bakal muncul di sini.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <ButtonLink href="/" variant="primary">
            Kembali ke Beranda
          </ButtonLink>
          <ButtonLink href="/jadwal" variant="secondary">
            Atur jadwal
          </ButtonLink>
        </div>
      </Card>
    );

  const greetings = [
    fresh ? `Ada ${fresh} kabar baru. Klik aku atau pilih saringan di bawah ya.` : "Semua udah kamu baca. Rapi banget!",
    "Jangan lupa catat jajan hari ini ya!",
    "Nabung sedikit-sedikit juga tetap nabung.",
  ];

  const group = (title: string, note: string, list: Notice[]) =>
    list.length > 0 && (
      <Card className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          <span className="rounded-full bg-lavender px-4 py-1 text-xs font-medium">{note}</span>
        </div>
        <ul className="flex flex-col gap-2">
          {list.map((notice) => {
            const look = lookOf(notice);
            return (
              <li key={notice.id}>
                <Link
                  href={notice.href}
                  onClick={() => markRead([notice.id])}
                  className={`angkat flex gap-4 rounded-tile border p-2 hover:border-primary ${isNew(notice) ? "border-line bg-bg" : "border-line/40"}`}
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-tile ${look.tone}`}>
                    <Icon name={look.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold wrap-anywhere">{notice.title}</span>
                      {isNew(notice) && <span className="shrink-0 rounded-full bg-ink px-2 py-1 text-xs font-medium text-white">Baru</span>}
                    </span>
                    <span className="block text-sm wrap-anywhere">{notice.body}</span>
                    <span className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted">
                      <span>{longDate(notice.date)}</span>
                      <span className="rounded-full border border-line/40 bg-surface px-4 py-1 font-semibold text-ink">{look.action}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    );

  const unreadList = shown.filter(isNew);
  const readList = shown.filter((notice) => !isNew(notice));

  return (
    <>
      <Card>
        <div className="flex items-center gap-4">
          <div onClick={() => setLine((n) => n + 1)} className="shrink-0 [&_button]:size-14 [&_button]:border-2 [&_button]:border-lavender [&_p]:hidden">
            <Mascot size="sm" />
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold">
              TAMI <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">Teman dompet</span>
            </p>
            <p role="status" className="text-sm text-muted">{greetings[line % greetings.length]}</p>
          </div>
        </div>
      </Card>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Saring notifikasi" className="flex flex-wrap gap-2">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`h-11 cursor-pointer rounded-full border px-4 text-xs font-semibold ${filter === value ? "border-ink bg-ink text-white" : "border-line/40 bg-surface hover:bg-lavender"}`}
            >
              {label} ({matches(value).length})
            </button>
          ))}
        </div>
        <Button variant="tertiary" className="ml-auto" onClick={() => markRead(notices.map((notice) => notice.id))}>
          Tandai semua dibaca
        </Button>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-card bg-surface p-4 text-sm text-muted shadow-card">Nggak ada yang cocok sama saringan ini.</p>
      ) : (
        <div className={`flex flex-col gap-4 lg:items-start ${unreadList.length && readList.length ? "lg:grid lg:grid-cols-2" : ""}`}>
          {group("Baru", `${unreadList.length} belum dibaca`, unreadList)}
          {group("Sebelumnya", "Sudah dibaca", readList)}
        </div>
      )}
    </>
  );
}
