"use client";

import { createContext, useContext, useEffect } from "react";
import { refreshAll } from "@/lib/accounts-actions";

/** Id space yang isinya sedang tampil. Dikirim ke server action yang menyimpan, karena cookie bisa diganti tab lain. */
const SpaceContext = createContext("");
export const useSpaceId = () => useContext(SpaceContext);

/** Diisi Screen: space yang namanya tampil di header. */
export const HeaderSpaceContext = createContext<string | undefined>(undefined);

/** Dipasang PageBody. key: isian dan pilihan dari space lain tidak boleh terbawa. */
export function SpaceScope({ id, children }: { id: string; children: React.ReactNode }) {
  const header = useContext(HeaderSpaceContext);
  // Space diganti di tab lain, lalu pindah menu di sini: header masih menyebut space yang lama.
  useEffect(() => {
    if (header && header !== id) refreshAll().catch(() => {});
  }, [header, id]);
  return (
    <SpaceContext key={id} value={id}>
      {children}
    </SpaceContext>
  );
}
