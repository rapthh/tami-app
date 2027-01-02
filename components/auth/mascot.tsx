"use client";

import { useEffect, useRef, useState } from "react";
import css from "./mascot.module.css";

const COINS = 12;
const random = (min: number, max: number) => min + Math.random() * (max - min);

const LINES = [
  "Halo! Aku TAMI.",
  "Jangan lupa catat jajan hari ini, ya.",
  "Nabung dikit-dikit juga kehitung, lho.",
  "Pencet lagi, koinnya masih ada!",
];

const SIZES = { sm: "size-24", md: "size-36", auth: "size-36 lg:size-64" };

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

/** Maskot TAMI. Diam: bernapas dan berkedip. Dipencet: menyapa, ngomong, dan menyemburkan koin. */
export function Mascot({ size = "md" }: { size?: keyof typeof SIZES }) {
  const [coins, setCoins] = useState<ReturnType<typeof burst>>([]);
  const [line, setLine] = useState("");
  const taps = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function tap(event: React.MouseEvent<HTMLButtonElement>) {
    const count = taps.current++;
    setLine(LINES[count % LINES.length]);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLine(""), 2400);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Dipencet beruntun: semburan lama dibiarkan, tapi dibatasi tiga sekaligus.
    const fresh = burst(count);
    setCoins((current) => [...current.slice(-2 * COINS), ...fresh]);
    event.currentTarget.animate([{ scale: 1 }, { scale: 0.92 }, { scale: 1.04 }, { scale: 1 }], { duration: 300, easing: "ease-out" });
  }

  return (
    <div className={`relative ${line ? css.greet : ""}`}>
      <button
        type="button"
        onClick={tap}
        aria-label="Sapa maskot TAMI"
        className={`flex cursor-pointer touch-manipulation items-center justify-center rounded-full border-4 border-white/30 bg-white shadow-card select-none ${SIZES[size]}`}
      >
        <Robot />
      </button>
      {/* Wadahnya selalu ada supaya pembaca layar membacakan isinya saat muncul. */}
      <p
        role="status"
        className={`pointer-events-none absolute bottom-0 left-1/2 z-10 w-max max-w-56 ${css.bubble}`}
      >
        {line && <span className="block rounded-card border border-line/60 bg-surface px-4 py-2 text-center text-xs font-semibold text-ink shadow-card">{line}</span>}
      </p>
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

// Warna di dalam gambar ini milik ilustrasinya sendiri, bukan token antarmuka.
function Robot() {
  return (
    <svg viewBox="0 0 180 190" fill="none" aria-hidden="true" className="size-3/4 overflow-visible">
      <ellipse className={css.shadow} cx="90" cy="177" rx="34" ry="7" fill="#2F3350" opacity="0.22" />
      <g className={css.body}>
        <rect x="69" y="149" width="15" height="22" rx="7.5" fill="#EDE5F8" stroke="#BBA8DF" strokeWidth="2.5" />
        <ellipse cx="76.5" cy="168" rx="8" ry="4" fill="#D8CAEF" />
        <rect x="96" y="149" width="15" height="22" rx="7.5" fill="#EDE5F8" stroke="#BBA8DF" strokeWidth="2.5" />
        <ellipse cx="103.5" cy="168" rx="8" ry="4" fill="#D8CAEF" />
        <g className={css.armLeft}>
          <rect x="44" y="122" width="17" height="28" rx="8.5" transform="rotate(18 52 122)" fill="#F5F0FC" stroke="#BBA8DF" strokeWidth="2.5" />
        </g>
        <g className={css.armRight}>
          <rect x="119" y="122" width="17" height="28" rx="8.5" transform="rotate(-18 127 122)" fill="#F5F0FC" stroke="#BBA8DF" strokeWidth="2.5" />
          <g className={css.coin}>
            <circle cx="144" cy="134" r="10.5" fill="#F6C358" stroke="#D99422" strokeWidth="2.2" />
            <circle cx="144" cy="134" r="6.5" stroke="#FFF2C7" strokeWidth="1.4" strokeDasharray="2.5 2" />
            <path d="M144 130V138M141.5 132.5H146.5" stroke="#9A6700" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </g>
        <rect x="63" y="114" width="54" height="43" rx="20" fill="#F7F3FC" stroke="#BBA8DF" strokeWidth="2.8" />
        <path d="M74 133H106C106 142 99 148 90 148C81 148 74 142 74 133Z" fill="#E5DAF6" stroke="#C5B3E6" strokeWidth="1.8" />
        <circle cx="90" cy="139" r="3" fill="#E5A035" />
        <g className={css.head}>
          <rect x="26" y="61" width="16" height="26" rx="8" fill="#DFD2F4" stroke="#BBA8DF" strokeWidth="2.5" />
          <rect x="30" y="68" width="5" height="12" rx="2.5" fill="#C4B1E6" />
          <rect x="138" y="61" width="16" height="26" rx="8" fill="#DFD2F4" stroke="#BBA8DF" strokeWidth="2.5" />
          <rect x="145" y="68" width="5" height="12" rx="2.5" fill="#C4B1E6" />
          <rect x="35" y="30" width="110" height="89" rx="34" fill="#F8F4FD" stroke="#BBA8DF" strokeWidth="3" />
          <path d="M39 54C39 39 51 30 67 30H113C129 30 141 39 141 54C130 46 111 43 90 43C69 43 50 46 39 54Z" fill="#EAE0F8" />
          <path d="M46 47C57 40 73 37 90 37C107 37 123 40 134 47" stroke="#B6A2DD" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="4 4.5" />
          <rect x="82" y="25" width="16" height="12" rx="6" fill="#F6C358" stroke="#D99422" strokeWidth="2" />
          <circle cx="90" cy="31" r="2.2" fill="#FFF4D1" />
          <rect x="46" y="47" width="88" height="62" rx="24" fill="#231F35" stroke="#3B3459" strokeWidth="2" />
          <path d="M56 54C62 51 74 51 82 52" stroke="#4D4573" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          <ellipse cx="60" cy="83" rx="6" ry="3.5" fill="#F29BB2" opacity="0.32" />
          <ellipse cx="120" cy="83" rx="6" ry="3.5" fill="#F29BB2" opacity="0.32" />
          <g className={css.eyesNormal}>
            <rect x="61" y="62" width="14" height="16" rx="7" fill="#B8C4D9" />
            <circle cx="65.5" cy="66.5" r="2.3" fill="#FFFFFF" opacity="0.85" />
            <rect x="105" y="62" width="14" height="16" rx="7" fill="#E5A035" />
            <circle cx="109.5" cy="66.5" r="2.3" fill="#FFF7DF" opacity="0.9" />
          </g>
          <g className={css.eyesHappy}>
            <path d="M60 72C62.5 64 73.5 64 76 72" stroke="#B8C4D9" strokeWidth="4" strokeLinecap="round" />
            <path d="M104 72C106.5 64 117.5 64 120 72" stroke="#E5A035" strokeWidth="4" strokeLinecap="round" />
          </g>
          <path className={css.mouthIdle} d="M77 86H103C103 95 97 101 90 101C83 101 77 95 77 86Z" fill="#FFFFFF" />
          <g className={css.mouthTalk}>
            <path d="M78 85H102C102 96 96.5 102 90 102C83.5 102 78 96 78 85Z" fill="#FFFFFF" />
            <ellipse cx="90" cy="96" rx="6.5" ry="3.5" fill="#F28FA8" />
          </g>
        </g>
      </g>
    </svg>
  );
}
