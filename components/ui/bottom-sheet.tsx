"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { shouldCloseSheet } from "../nav-logic.ts";
import { focusOnMount } from "./focus";
import { Icon } from "./icon";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Form sudah diisi: geser, ketuk latar, dan Escape tidak menutup. Hanya tombol tutup. */
  dirty?: boolean;
  /** Pindahkan fokus ke judul, misalnya saat isi sheet berganti. */
  focusTitle?: boolean;
  /** Konfirmasi pendek: tetap di tengah. Selain itu, di 1024 ke atas jadi panel kanan. */
  center?: boolean;
  /** Sesudah animasi tutup selesai dan fokus sudah kembali ke pemicu. */
  onClosed?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** Posisi di luar layar: dari kanan kalau sedang tampil sebagai panel, selain itu dari bawah. */
const offscreen = (center: boolean) =>
  !window.matchMedia("(min-width: 1024px)").matches ? "translateY(100%)" : center ? "translateY(12px) scale(0.94)" : "translateX(calc(100% + 16px))";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Klik pada ::backdrop bertarget <dialog>, tapi posisinya di luar kotak dialog.
function onBackdrop(event: React.MouseEvent<HTMLDialogElement>) {
  const { top, bottom, left, right } = event.currentTarget.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  return event.target === event.currentTarget && (x < left || x > right || y < top || y > bottom);
}

function slide(dialog: HTMLDialogElement, from: string, to: string, token: "--dur-enter" | "--dur-exit") {
  const enter = token === "--dur-enter";
  const style = getComputedStyle(document.documentElement);
  // Desktop: panel dan dialog masuk sedikit lebih lembut, dialog sambil memudar (desain desktop).
  const desktop = window.matchMedia("(min-width: 1024px)").matches;
  const frame = (transform: string) => (transform.includes("scale") ? { transform, opacity: 0 } : { transform });
  return dialog.animate([frame(from), frame(to)], {
    duration: reducedMotion() ? 0 : desktop && enter ? 280 : parseFloat(style.getPropertyValue(token)),
    easing: desktop && enter ? "cubic-bezier(0.22, 1, 0.36, 1)" : style.getPropertyValue(enter ? "--ease-enter" : "--ease-exit") || "ease",
    fill: enter ? "none" : "forwards",
  });
}

export function BottomSheet({ open, onClose, title, dirty = false, focusTitle, center = false, onClosed, footer, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ startY: number; lastY: number; lastT: number; velocity: number } | null>(null);
  const downOnBackdrop = useRef(false);
  const titleId = useId();
  const [kept, setKept] = useState(0);

  const closed = useEffectEvent(() => onClosed?.());

  useEffect(() => {
    const dialog = ref.current!;
    if (open) dialog.style.transform = "";
    if (open && !dialog.open) {
      dialog.showModal();
      const field = dialog.querySelector<HTMLElement>("[data-sheet-body] :is(input, select, textarea):not(:disabled)");
      // Grup radio: fokus ke pilihan yang aktif, bukan yang pertama.
      const checked = dialog.querySelector<HTMLElement>("[data-sheet-body] input:checked");
      (checked ?? field ?? dialog.querySelector<HTMLElement>("[data-sheet-close]"))?.focus({ preventScroll: true });
      slide(dialog, offscreen(center), "none", "--dur-enter");
    } else if (!open && dialog.open) {
      const animation = slide(dialog, dialog.style.transform || "none", offscreen(center), "--dur-exit");
      animation.onfinish = () => {
        dialog.close(); // fokus kembali ke pemicu (bawaan <dialog>)
        dialog.style.transform = "";
        animation.cancel();
        closed();
      };
      return () => animation.cancel();
    }
  }, [open, center]);

  // Pemilik boleh tetap membuka sheet walau diminta tutup (keluar saat offline): kembalikan ke tempatnya.
  const restore = useEffectEvent(() => {
    const dialog = ref.current!;
    if (!open) return;
    if (!dialog.open) dialog.showModal();
    const from = dialog.style.transform;
    dialog.style.transform = "";
    if (from) slide(dialog, from, "none", "--dur-enter");
  });
  useEffect(() => restore(), [kept]);

  // Keyboard HP: tinggi maksimal ikut layar yang terlihat, sheet naik setinggi keyboard.
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = ref.current!;
    if (!open || !viewport) return;
    const update = () => {
      const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      dialog.style.setProperty("--vvh", `${viewport.height}px`);
      dialog.style.setProperty("--kb", `${keyboard}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [open]);

  const requestClose = () => {
    if (!dirty) onClose();
  };

  // Escape ditahan di document, bukan di <dialog>: kalau fokus keluar dari sheet, keydown tidak lewat dialog,
  // dan Chrome hanya mengizinkan `cancel` dibatalkan sekali tanpa interaksi baru.
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    requestClose();
  });
  useEffect(() => {
    if (!open) return;
    const listener = (event: KeyboardEvent) => onEscape(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [open]);

  function endDrag(event: React.PointerEvent, cancelled: boolean) {
    const state = drag.current;
    const dialog = ref.current!;
    if (!state) return;
    drag.current = null;
    const offset = Math.max(0, event.clientY - state.startY);
    const velocity = event.timeStamp - state.lastT > 100 ? 0 : state.velocity;
    if (!cancelled && !dirty && shouldCloseSheet(offset, velocity)) {
      onClose(); // animasi tutup melanjutkan dari posisi jari
      setKept((count) => count + 1);
      return;
    }
    const from = dialog.style.transform;
    dialog.style.transform = "";
    if (from) slide(dialog, from, "none", "--dur-enter");
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      // Browser bisa menutup paksa (misalnya tombol back Android dua kali).
      // Form terisi dibuka lagi (isinya masih ada); selain itu samakan state pemiliknya.
      onClose={() => {
        if (!open) return;
        if (dirty) return ref.current!.showModal();
        onClose();
        setKept((count) => count + 1);
      }}
      onPointerDown={(event) => {
        downOnBackdrop.current = onBackdrop(event);
      }}
      onClick={(event) => {
        if (downOnBackdrop.current && onBackdrop(event)) requestClose();
      }}
      className={`m-0 bottom-(--kb,0px) mt-auto max-h-[calc(var(--vvh,100dvh)*0.88)] w-full max-w-none flex-col rounded-t-sheet border border-white bg-white/95 p-0 text-ink shadow-float backdrop-blur-xl backdrop:bg-ink/40 open:flex md:m-auto md:max-h-[calc(var(--vvh,100dvh)*0.85)] md:w-120 md:rounded-sheet ${center ? "" : "lg:my-4 lg:mr-4 lg:ml-auto lg:h-[calc(100dvh-32px)] lg:max-h-none"}`}
    >
      <div
        className="touch-none select-none md:touch-auto md:pt-2"
        onPointerDown={(event) => {
          if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
          if (window.matchMedia("(min-width: 768px)").matches) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { startY: event.clientY, lastY: event.clientY, lastT: event.timeStamp, velocity: 0 };
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (!state) return;
          const elapsed = event.timeStamp - state.lastT;
          if (elapsed > 0) state.velocity = (event.clientY - state.lastY) / elapsed;
          state.lastY = event.clientY;
          state.lastT = event.timeStamp;
          ref.current!.style.transform = `translateY(${Math.max(0, event.clientY - state.startY)}px)`;
        }}
        onPointerUp={(event) => endDrag(event, false)}
        onPointerCancel={(event) => endDrag(event, true)}
      >
        <div className="flex h-6 items-center justify-center md:hidden">
          <div className="h-1 w-10 rounded-full bg-line" />
        </div>
        <div className="flex items-center justify-between gap-2 px-4">
          <h2
            id={titleId}
            ref={focusTitle ? focusOnMount : undefined}
            tabIndex={focusTitle ? -1 : undefined}
            className="min-w-0 font-display text-lg font-semibold wrap-anywhere"
          >
            {title}
          </h2>
          <button
            type="button"
            data-sheet-close
            aria-label="Tutup"
            onClick={onClose}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-lavender active:scale-[0.97] active:bg-lavender"
          >
            <Icon name="close" />
          </button>
        </div>
      </div>
      <div data-sheet-body className={`flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-2 ${center ? "" : "lg:flex-1"}`}>
        {children}
      </div>
      {footer && <div className="p-4 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</div>}
    </dialog>
  );
}
