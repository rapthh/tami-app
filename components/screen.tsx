"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AuthHeader } from "./auth/auth-page";
import { BOTTOM_NAV } from "./nav-items";
import { slideClass } from "./nav-logic.ts";
import { PageHeader } from "./page";

// Urutan menentukan arah geser (DESIGN.md 8.3); teksnya jadi H1.
const ROUTES = {
  app: BOTTOM_NAV.map((item) => [item.href, item.label]),
  auth: [
    ["/masuk", "Masuk"],
    ["/daftar", "Daftar"],
    ["/lupa-password", "Lupa password"],
    ["/password-baru", "Buat password baru"],
  ],
};

/** Kerangka layar: header diam, hanya isi yang di-mount ulang dan bergeser saat pindah rute. */
export function Screen({ group, children }: { group: keyof typeof ROUTES; children: React.ReactNode }) {
  const pathname = usePathname();
  const index = ROUTES[group].findIndex(([href]) => href === pathname);
  const title = ROUTES[group][index]?.[1];

  const [shown, setShown] = useState({ pathname, index, slide: "" });
  if (shown.pathname !== pathname) setShown({ pathname, index, slide: slideClass(shown.index, index) });

  // Next tidak menggulir kalau puncak isi masih terlihat, jadi header bisa tertinggal setengah di luar layar.
  // Tombol back/forward dikecualikan supaya posisi scroll dipulihkan browser.
  const popped = useRef(false);
  useEffect(() => {
    const onPop = () => (popped.current = true);
    // capture: harus jalan sebelum listener Next, yang bisa langsung merender.
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, []);
  useLayoutEffect(() => {
    if (shown.slide && !popped.current) window.scrollTo(0, 0);
    popped.current = false;
  }, [shown]);

  const content = (
    <div key={pathname} className={`${shown.slide} ${group === "auth" ? "flex flex-col gap-4" : ""}`}>
      {children}
    </div>
  );

  if (group === "app") {
    return (
      <>
        {title && <PageHeader title={title} />}
        {content}
      </>
    );
  }
  return (
    <>
      {title && <AuthHeader title={title} />}
      <main className="overflow-x-clip p-4">
        <div className="mx-auto max-w-100">{content}</div>
      </main>
    </>
  );
}
