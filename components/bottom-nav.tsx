"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useEffectEvent, useLayoutEffect, useOptimistic, useRef, useState } from "react";
import { BOTTOM_NAV } from "./nav-items";
import { activeIndex, boxAt, isDrag, nearestIndex, type Box } from "./nav-logic.ts";
import { Icon } from "./ui/icon";

const HREFS = BOTTOM_NAV.map((item) => item.href);
const HOME = HREFS.indexOf("/");
const MOVE = ["transform", "width", "height"].map((p) => `${p} var(--dur-enter) var(--ease-enter)`).join(", ");

type Drag = { pointerId: number; startX: number; boxes: Box[]; index: number; moving: boolean };

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const routeIndex = activeIndex(pathname, HREFS);
  // Optimistis: indikator pindah saat ditekan, lalu rute menyusul.
  const [tapped, setTapped] = useOptimistic(routeIndex);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const shown = dragIndex ?? tapped;

  const bar = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const placed = useRef(false);

  // Posisi dan ukuran dibaca dari elemen aslinya, relatif terhadap bar (di dalam garis tepinya).
  const measure = useCallback(() => {
    const origin = bar.current!.getBoundingClientRect();
    return links.current.map((link, i): Box => {
      const rect = link!.getBoundingClientRect();
      return {
        x: rect.left - origin.left - bar.current!.clientLeft,
        y: rect.top - origin.top - bar.current!.clientTop,
        width: rect.width,
        height: rect.height,
        border: i === HOME ? 4 : 0,
      };
    });
  }, []);

  const draw = useCallback((box: Box, animate: boolean) => {
    const style = indicator.current!.style;
    style.transition = animate ? MOVE : "none";
    style.transform = `translate(${box.x}px, ${box.y}px)`;
    style.width = `${box.width}px`;
    style.height = `${box.height}px`;
    style.borderWidth = `${box.border}px`;
    style.opacity = "1";
  }, []);

  const place = useCallback(
    (index: number, animate: boolean) => {
      // Bar tersembunyi (md ke atas) atau rute di luar menu: indikator disembunyikan.
      if (index < 0 || !bar.current!.offsetWidth) {
        indicator.current!.style.opacity = "0";
        placed.current = false;
        return;
      }
      draw(measure()[index], animate && placed.current);
      placed.current = true;
    },
    [draw, measure],
  );

  useLayoutEffect(() => {
    if (!drag.current?.moving) place(shown, true);
  }, [shown, place]);

  const replace = useEffectEvent(() => place(shown, false));
  useEffect(() => {
    let width = bar.current!.offsetWidth;
    const observer = new ResizeObserver(() => {
      // Saat nav di-unmount, ref sudah dilepas sebelum observer sempat diputus.
      if (!bar.current || bar.current.offsetWidth === width || drag.current?.moving) return;
      width = bar.current!.offsetWidth;
      replace();
    });
    observer.observe(bar.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const typing = document.activeElement?.matches("input, textarea") ?? false;
      setKeyboardOpen(typing && window.innerHeight - viewport.height > 150);
    };
    // focusout terjadi sebelum fokus pindah, jadi cek di giliran berikutnya.
    const later = () => setTimeout(update);
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", later);
    document.addEventListener("focusout", later);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", later);
      document.removeEventListener("focusout", later);
    };
  }, []);

  function go(index: number) {
    startTransition(() => {
      setTapped(index);
      router.push(HREFS[index]);
    });
  }

  function finishDrag(commit: boolean) {
    const state = drag.current;
    drag.current = null;
    if (!state?.moving) return;
    const target = commit ? state.index : tapped;
    setDragIndex(null);
    place(target, true);
    if (target !== tapped) go(target);
  }

  // Escape membatalkan geser, di mana pun fokusnya.
  const cancelDrag = useEffectEvent(() => finishDrag(false));
  const dragging = dragIndex !== null;
  useEffect(() => {
    if (!dragging) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancelDrag();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dragging]);

  return (
    <nav
      aria-label="Menu utama"
      inert={keyboardOpen}
      className={`fixed inset-x-4 bottom-[max(16px,calc(env(safe-area-inset-bottom)+8px))] z-30 mx-auto max-w-96 touch-none select-none transition-[translate] duration-(--dur-exit) ease-exit [-webkit-touch-callout:none] md:hidden ${keyboardOpen ? "translate-y-[250%]" : ""}`}
      onPointerDown={(event) => {
        if (drag.current?.moving) return;
        const link = (event.target as HTMLElement).closest("a");
        const index = links.current.indexOf(link);
        if (event.button !== 0 || !link || index !== shown) return;
        drag.current = { pointerId: event.pointerId, startX: event.clientX, boxes: measure(), index, moving: false };
      }}
      onPointerMove={(event) => {
        const state = drag.current;
        if (!state || event.pointerId !== state.pointerId) return;
        // Tombol mouse sudah lepas di luar nav sebelum geser dimulai.
        if (!state.moving && event.buttons === 0) {
          drag.current = null;
          return;
        }
        if (!state.moving) {
          if (!isDrag(event.clientX - state.startX)) return;
          state.moving = true;
          suppressClick.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        const x = event.clientX - bar.current!.getBoundingClientRect().left - bar.current!.clientLeft;
        state.index = nearestIndex(x, state.boxes);
        setDragIndex(state.index);
        draw(boxAt(x, state.boxes), false);
      }}
      onPointerUp={(event) => {
        if (drag.current && event.pointerId !== drag.current.pointerId) return; // jari lain
        finishDrag(true);
        // click (kalau ada) terjadi sebelum timeout ini.
        setTimeout(() => (suppressClick.current = false));
      }}
      onPointerCancel={(event) => {
        if (drag.current && event.pointerId !== drag.current.pointerId) return;
        finishDrag(false);
        suppressClick.current = false;
      }}
      // Sesudah geser, klik bawaan dibatalkan supaya tidak pindah dua kali.
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <div
        ref={bar}
        className="group relative flex h-14 items-center rounded-full border border-white bg-white/90 p-1 shadow-float backdrop-blur-xl"
      >
        {/* Lapisan: latar lingkaran Beranda, indikator, lalu ikon dan label. */}
        <span
          aria-hidden="true"
          className="absolute -top-[17px] left-1/2 size-16 -translate-x-1/2 rounded-full border border-line bg-white shadow-float transition-[scale] duration-(--dur-press) ease-out motion-safe:group-has-[[data-home]:active]:scale-95"
        />
        <span
          ref={indicator}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-full border-0 border-white bg-lavender opacity-0"
        />
        {BOTTOM_NAV.map((item, i) => {
          const active = i === shown;
          const home = i === HOME;
          const link = (
            <Link
              ref={(element) => {
                links.current[i] = element;
              }}
              href={item.href}
              // Isi harus sudah ada saat ditekan. Kalau lewat loading.tsx, React menahannya 300ms dan gesernya keburu selesai.
              // shortcut: halaman bisa dari cache sampai 5 menit; kalau sudah berisi data, segarkan sesudah menyimpan.
              // Ganti atau hilangnya sesi ditangani components/auth/session-guard.tsx.
              prefetch={true}
              draggable={false}
              data-home={home || undefined}
              aria-current={active ? "page" : undefined}
              onNavigate={(event) => {
                event.preventDefault();
                // i !== tapped: masih memuat menu lain, jadi ketukan ini membatalkannya.
                if (i !== tapped || item.href !== pathname) return go(i);
                const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
              }}
              className={`group/item z-20 flex items-center justify-center rounded-full text-xs transition-colors duration-(--dur-press) ease-out ${
                home ? "absolute -top-[17px] left-1/2 size-16 -translate-x-1/2" : "relative h-12 w-full"
              } ${active ? "font-semibold text-ink" : "font-medium text-muted hover:text-ink"}`}
            >
              <span className="flex min-w-0 flex-col items-center transition-[scale] duration-(--dur-press) ease-out motion-safe:group-active/item:scale-95">
                <Icon name={item.icon} filled={active} />
                <span className="leading-4">{item.label}</span>
              </span>
            </Link>
          );
          return (
            <div key={item.href} className="flex min-w-0 flex-1 justify-center">
              {link}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
