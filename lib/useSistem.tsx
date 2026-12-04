"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Penyimpanan, penyimpananBrowser } from "./penyimpanan";
import { bacaSesi, Sesi, siapkanAdminAwal, simpanSesi } from "./demo";
import { bacaD2, bacaD4 } from "./sistem";
import { Admin, Pelanggan } from "./types";

interface KonteksSistem {
  siap: boolean;
  st: Penyimpanan;
  sesi: Sesi;
  /** Pelanggan yang sedang masuk (UC-08), dicocokkan ulang ke D2. */
  pelangganAktif: Pelanggan | null;
  /** Owner/Admin yang sedang masuk (UC-09), dicocokkan ulang ke D4. */
  adminAktif: Admin | null;
  setSesi: (s: Sesi) => void;
  /** Panggil setelah menulis data agar semua halaman membaca ulang. */
  segarkan: () => void;
  versi: number;
}

const Konteks = createContext<KonteksSistem | null>(null);

export function PenyediaSistem({ children }: { children: ReactNode }) {
  const st = useMemo(() => penyimpananBrowser(), []);
  const [siap, setSiap] = useState(false);
  const [versi, setVersi] = useState(0);
  const [sesi, setSesiState] = useState<Sesi>(null);

  useEffect(() => {
    let batal = false;
    siapkanAdminAwal(st)
      .catch(() => { /* penyimpanan browser diblokir: halaman tetap jalan tanpa akun admin */ })
      .finally(() => {
        if (batal) return;
        setSesiState(bacaSesi(st));
        setSiap(true);
      });
    return () => { batal = true; };
  }, [st]);

  const segarkan = useCallback(() => {
    setSesiState(bacaSesi(st));
    setVersi((v) => v + 1);
  }, [st]);

  const setSesi = useCallback(
    (s: Sesi) => {
      simpanSesi(st, s);
      segarkan();
    },
    [st, segarkan],
  );

  const pelangganAktif = useMemo(() => {
    if (!siap || sesi?.peran !== "pelanggan") return null;
    return bacaD2(st).find((p) => p.id === sesi.idPelanggan) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siap, sesi, st, versi]);

  const adminAktif = useMemo(() => {
    if (!siap || sesi?.peran !== "admin") return null;
    return bacaD4(st).find((a) => a.id === sesi.idAdmin) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siap, sesi, st, versi]);

  return (
    <Konteks.Provider value={{ siap, st, sesi, pelangganAktif, adminAktif, setSesi, segarkan, versi }}>
      {children}
    </Konteks.Provider>
  );
}

export function useSistem() {
  const k = useContext(Konteks);
  if (!k) throw new Error("useSistem harus dipakai di dalam PenyediaSistem");
  return k;
}
