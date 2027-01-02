"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import maskot from "./maskot.webp";

const COINS = 12;
const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Satu semburan: koin disebar melingkar ke segala arah. */
function burst(id: number) {
  return Array.from({ length: COINS }, (_, i) => {
    const angle = ((i + random(-0.3, 0.3)) / COINS) * 2 * Math.PI;
    const distance = random(72, 128);
    return {
      key: `${id}-${i}`,
      style: {
        "--x": `${Math.cos(angle) * distance}px`,
        "--y": `${Math.sin(angle) * distance - 24}px`,
        "--r": `${random(-180, 180)}deg`,
      } as React.CSSProperties,
    };
  });
}

/** Maskot layar akun; dipencet, dia memantul dan menyemburkan koin (DESIGN.md 7.2). */
export function Mascot() {
  const [coins, setCoins] = useState<ReturnType<typeof burst>>([]);
  const next = useRef(0);

  function tap(event: React.MouseEvent<HTMLButtonElement>) {
    // Dipencet beruntun: semburan lama dibiarkan, tapi dibatasi tiga sekaligus.
    const fresh = burst(next.current++);
    setCoins((current) => [...current.slice(-2 * COINS), ...fresh]);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.currentTarget.animate([{ scale: 1 }, { scale: 0.88 }, { scale: 1.08 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={tap}
        aria-label="Pencet maskot TAMI, keluar koin"
        className="block size-36 cursor-pointer touch-manipulation rounded-full border border-white/25 bg-white/15 p-2 select-none lg:size-64"
      >
        <Image
          src={maskot}
          alt=""
          priority
          draggable={false}
          sizes="(min-width: 1024px) 240px, 128px"
          className="size-full rounded-full object-cover"
        />
      </button>
      {coins.map((coin) => (
        <span
          key={coin.key}
          aria-hidden="true"
          style={coin.style}
          onAnimationEnd={() => setCoins((current) => current.filter((other) => other.key !== coin.key))}
          className="koin pointer-events-none absolute top-1/2 left-1/2 -mt-4 -ml-4 flex size-8 items-center justify-center rounded-full border-2 border-white bg-amber text-xs font-bold text-ink"
        >
          Rp
        </span>
      ))}
    </div>
  );
}
