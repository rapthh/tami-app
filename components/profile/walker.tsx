"use client";

import { useState } from "react";
import { Mascot } from "../auth/mascot";
import styles from "./walker.module.css";

const SPOTS = [46, 54, 36];

/** Hiasan di sela header, hanya 1024 ke atas supaya tidak menutupi isi di HP. Dipencet: menyapa lalu pindah. */
export function Walker() {
  const [step, setStep] = useState(0);
  return (
    <div className={`${styles.walker} pointer-events-none absolute -top-28 z-20 hidden -translate-x-1/2 lg:block`} style={{ left: `${SPOTS[step % SPOTS.length]}%` }}>
      <div onClick={() => setStep((n) => n + 1)} className="pointer-events-auto">
        <Mascot size="sm" />
      </div>
    </div>
  );
}
