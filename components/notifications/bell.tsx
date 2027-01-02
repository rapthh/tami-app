"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { longDate } from "@/lib/transactions";
import { Mascot } from "../auth/mascot";
import { Icon } from "../ui/icon";
import { loadNotices } from "./load";
import { lookOf } from "./look";
import { markRead, useRead } from "./read-state";

type Data = Awaited<ReturnType<typeof loadNotices>>;

/**
 * Lonceng di header; angkanya yang belum dibaca.
 * 1024 ke atas membuka dropdown (acuan dropdown_notifikasi), di bawahnya pindah ke halaman Notifikasi.
 */
export function Bell({ ids, className }: { ids: string[]; className: string }) {
  const read = useRead();
  const unread = read ? ids.filter((id) => !read.has(id)).length : 0;
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Ketukan di lonceng saat terbuka sudah ditutup browser (light dismiss); jangan dibuka lagi.
  const wasOpen = useRef(false);
  const [open, setOpen] = useState(false);
  // undefined = memuat, null = gagal dibaca.
  const [data, setData] = useState<Data>();
  const [line, setLine] = useState(0);

  function toggle(event: React.MouseEvent<HTMLAnchorElement>) {
    const skip = wasOpen.current;
    wasOpen.current = false;
    if (event.ctrlKey || event.metaKey || event.shiftKey || !window.matchMedia("(min-width: 1024px)").matches) return;
    const element = panel.current;
    if (!element?.showPopover) return;
    event.preventDefault();
    if (skip) return;
    if (element.matches(":popover-open")) return element.hidePopover();
    const box = event.currentTarget.getBoundingClientRect();
    element.style.top = `${box.bottom + 12}px`;
    element.style.right = `${Math.max(16, document.documentElement.clientWidth - box.right)}px`;
    element.style.maxHeight = `${window.innerHeight - box.bottom - 28}px`;
    element.showPopover();
    setData(undefined);
    setLine(0);
    loadNotices().then(setData, () => setData(null));
  }

  const close = () => panel.current?.hidePopover();
  const isNew = (id: string) => read !== null && !read.has(id);
  // Yang belum dibaca didahulukan; sisanya urutan terbaru.
  const shown = data ? [...data.notices].sort((a, b) => Number(isNew(b.id)) - Number(isNew(a.id))).slice(0, 3) : [];
  const fresh = data ? data.notices.filter((notice) => isNew(notice.id)).length : unread;
  const lines = [
    fresh ? `Ada ${fresh} kabar baru nih!` : "Semua udah kamu baca. Santai dulu~",
    "Jangan lupa catat jajan hari ini ya!",
    "Nabung sedikit-sedikit juga tetap nabung.",
  ];

  return (
    <>
      <Link
        href="/lainnya/notifikasi"
        aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
        aria-controls={panelId}
        aria-expanded={open || undefined}
        onPointerDown={() => (wasOpen.current = panel.current?.matches(":popover-open") ?? false)}
        onClick={toggle}
        className={`relative flex size-10 shrink-0 items-center justify-center rounded-full ${className}`}
      >
        <Icon name="notifications" />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-expense px-1 text-xs font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        role="dialog"
        aria-label="Notifikasi terbaru"
        onToggle={(event) => setOpen(event.newState === "open")}
        className="inset-auto m-0 w-100 overflow-x-hidden overflow-y-auto rounded-card border border-line/40 bg-surface p-0 text-left text-ink shadow-float"
      >
        <div className="flex items-center gap-2 bg-lavender px-4 py-2">
          <h2 className="font-display text-base font-semibold">Notifikasi</h2>
          {fresh > 0 && <span className="rounded-full bg-white px-2 py-1 text-xs font-medium">{fresh} baru</span>}
          <button
            type="button"
            disabled={!fresh || !data}
            onClick={() => data && markRead(data.notices.map((notice) => notice.id))}
            className="ml-auto h-9 cursor-pointer rounded-full bg-white px-4 text-xs font-semibold hover:bg-blue disabled:cursor-default disabled:opacity-45"
          >
            Tandai dibaca
          </button>
        </div>
        <div className="flex items-center gap-2 border-b border-line/40 px-4 py-2">
          <div onClick={() => setLine((n) => n + 1)} className="shrink-0 [&_button]:size-12 [&_button]:border-2 [&_button]:border-lavender [&_p]:hidden">
            <Mascot size="sm" />
          </div>
          <p role="status" className="min-w-0 flex-1 rounded-tile border border-line/40 bg-lavender/60 px-4 py-2 text-xs font-medium">
            {lines[line % lines.length]}
          </p>
        </div>
        {data === undefined ? (
          <p role="status" className="p-4 text-sm text-muted">Memuat...</p>
        ) : data === null ? (
          <p role="alert" className="p-4 text-sm text-expense-strong">Belum kebaca. Tutup, lalu buka lagi.</p>
        ) : shown.length === 0 ? (
          <p className="p-4 text-sm text-muted">Belum ada notifikasi.</p>
        ) : (
          <ul className="divide-y divide-line/40">
            {shown.map((notice) => {
              const look = lookOf(notice);
              return (
                <li key={notice.id}>
                  <Link
                    href={notice.href}
                    onClick={() => {
                      markRead([notice.id]);
                      close();
                    }}
                    className={`flex gap-2 px-4 py-2 hover:bg-lavender/60 focus-visible:-outline-offset-2 ${isNew(notice.id) ? "bg-bg" : ""}`}
                  >
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-tile ${look.tone}`}>
                      <Icon name={look.icon} size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold wrap-anywhere">{notice.title}</span>
                        {isNew(notice.id) && (
                          <span className="mt-1 size-2 shrink-0 rounded-full bg-primary">
                            <span className="sr-only">Baru</span>
                          </span>
                        )}
                      </span>
                      <span className="block text-xs wrap-anywhere">{notice.body}</span>
                      <span className="flex justify-between gap-2 pt-1 text-xs text-muted">
                        <span>{longDate(notice.date)}</span>
                        <span className="font-semibold">{look.action}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-line/40 bg-bg px-4 text-xs">
          <span className="min-w-0 truncate text-muted">{data?.space}</span>
          <Link href="/lainnya/notifikasi" onClick={close} className="flex h-11 shrink-0 items-center font-semibold hover:underline">
            Lihat semua
          </Link>
        </div>
      </div>
    </>
  );
}
