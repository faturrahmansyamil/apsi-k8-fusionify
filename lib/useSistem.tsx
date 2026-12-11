"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Balasan,
  Cuplikan,
  daftarPelanggan as daftarDiServer,
  keluar as keluarDiServer,
  kirimLaporan as kirimDiServer,
  kosongkanSemua as kosongkanDiServer,
  loginAdmin as loginAdminDiServer,
  loginPelanggan as loginPelangganDiServer,
  muatDariServer,
  perbaruiStatus as perbaruiDiServer,
  PESAN_GANGGUAN,
  setujuiPendaftaran as setujuiDiServer,
  tolakPendaftaran as tolakDiServer,
} from "./klien";
import { bacaGangguanLokal, bacaToken, simpanGangguanLokal, simpanToken } from "./sesiLokal";
import { InputLaporan, InputPendaftaran } from "./sistem";
import { Admin, LaporanKendala, NotifikasiSimulasi, Pelanggan, Pendaftaran, StatusLaporan } from "./types";

interface DataTampil {
  pendaftaran: Pendaftaran[];
  pelanggan: Pelanggan[];
  laporan: LaporanKendala[];
  notifikasi: NotifikasiSimulasi[];
}

const DATA_KOSONG: DataTampil = { pendaftaran: [], pelanggan: [], laporan: [], notifikasi: [] };

interface KonteksSistem {
  siap: boolean;
  galatMuat: string;
  data: DataTampil;
  pelangganAktif: Pelanggan | null;
  adminAktif: Admin | null;
  gangguan: boolean;
  setGangguan: (nyala: boolean) => void;
  segarkan: () => Promise<void>;
  daftarPelanggan: (input: InputPendaftaran) => Promise<Balasan<Pendaftaran>>;
  loginPelanggan: (email: string, password: string) => Promise<Balasan<Pelanggan>>;
  loginAdmin: (email: string, password: string) => Promise<Balasan<Admin>>;
  keluar: () => Promise<void>;
  setujuiPendaftaran: (id: string) => Promise<Balasan<Pelanggan>>;
  tolakPendaftaran: (id: string, alasan: string) => Promise<Balasan<Pendaftaran>>;
  kirimLaporan: (input: InputLaporan) => Promise<Balasan<LaporanKendala>>;
  perbaruiStatus: (
    nomorTiket: string,
    status: StatusLaporan,
    catatan: string,
    opsi?: { gangguanKoneksi?: boolean },
  ) => Promise<Balasan<LaporanKendala>>;
  kosongkanSemua: () => Promise<Balasan<null>>;
}

const Konteks = createContext<KonteksSistem | null>(null);

function terapkanPeran(
  cuplikan: Cuplikan,
  setAdmin: (a: Admin | null) => void,
  setPelanggan: (p: Pelanggan | null) => void,
) {
  switch (cuplikan.peran) {
    case "admin":
      setAdmin(cuplikan.admin);
      setPelanggan(null);
      return;
    case "pelanggan":
      setAdmin(null);
      setPelanggan(cuplikan.pelangganAktif);
      return;
    default: {
      const tidakDikenal: never = cuplikan.peran;
      throw new Error(tidakDikenal);
    }
  }
}

export function PenyediaSistem({ children }: { children: ReactNode }) {
  const [siap, setSiap] = useState(false);
  const [galatMuat, setGalatMuat] = useState("");
  const [data, setData] = useState<DataTampil>(DATA_KOSONG);
  const [pelangganAktif, setPelangganAktif] = useState<Pelanggan | null>(null);
  const [adminAktif, setAdminAktif] = useState<Admin | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [gangguan, setGangguanState] = useState(false);
  const tokenRef = useRef<string | null>(null);

  const reset = useCallback(() => {
    setData(DATA_KOSONG);
    setPelangganAktif(null);
    setAdminAktif(null);
  }, []);

  const terapkan = useCallback((cuplikan: Cuplikan) => {
    terapkanPeran(cuplikan, setAdminAktif, setPelangganAktif);
    setData({
      pendaftaran: cuplikan.pendaftaran,
      pelanggan: cuplikan.pelanggan,
      laporan: cuplikan.laporan,
      notifikasi: cuplikan.notifikasi,
    });
  }, []);

  const gantiToken = useCallback((berikut: string | null) => {
    tokenRef.current = berikut;
    simpanToken(berikut);
    setToken(berikut);
  }, []);

  const segarkan = useCallback(async () => {
    const sekarang = tokenRef.current ?? bacaToken();
    if (!sekarang) {
      gantiToken(null);
      reset();
      setGalatMuat("");
      setSiap(true);
      return;
    }
    const hasil = await muatDariServer(sekarang);
    if (!hasil.ok) {
      if (hasil.kode === "sesi") {
        gantiToken(null);
        reset();
        setGalatMuat("");
      } else {
        tokenRef.current = sekarang;
        setToken(sekarang);
        setGalatMuat(hasil.pesan || PESAN_GANGGUAN);
      }
      setSiap(true);
      return;
    }
    tokenRef.current = sekarang;
    setToken(sekarang);
    setGalatMuat("");
    terapkan(hasil.cuplikan);
    setSiap(true);
  }, [gantiToken, reset, terapkan]);

  useEffect(() => {
    setGangguanState(bacaGangguanLokal());
    tokenRef.current = bacaToken();
    let batal = false;
    muatDariServer(tokenRef.current ?? "").then((hasil) => {
      if (batal) return;
      if (!tokenRef.current) {
        setSiap(true);
        return;
      }
      if (!hasil.ok) {
        if (hasil.kode === "sesi") gantiToken(null);
        else setGalatMuat(hasil.pesan || PESAN_GANGGUAN);
        setSiap(true);
        return;
      }
      setToken(tokenRef.current);
      terapkan(hasil.cuplikan);
      setSiap(true);
    });
    return () => { batal = true; };
  }, [gantiToken, terapkan]);

  useEffect(() => {
    if (!token) return;
    let batal = false;
    const muatUlang = () => {
      if (document.visibilityState === "hidden") return;
      void segarkan().then(() => { if (batal) return; });
    };
    const id = window.setInterval(muatUlang, 20_000);
    window.addEventListener("focus", muatUlang);
    document.addEventListener("visibilitychange", muatUlang);
    return () => {
      batal = true;
      window.clearInterval(id);
      window.removeEventListener("focus", muatUlang);
      document.removeEventListener("visibilitychange", muatUlang);
    };
  }, [token, segarkan]);

  const setGangguan = useCallback((nyala: boolean) => {
    simpanGangguanLokal(nyala);
    setGangguanState(nyala);
  }, []);

  const lepasJikaSesiHilang = useCallback((kode?: string) => {
    if (kode !== "sesi") return;
    gantiToken(null);
    reset();
    setGalatMuat("");
  }, [gantiToken, reset]);

  const daftarPelanggan = useCallback((input: InputPendaftaran) => daftarDiServer(input), []);

  const loginPelanggan = useCallback(async (email: string, password: string) => {
    const hasil = await loginPelangganDiServer(email, password);
    if (!hasil.ok || !hasil.token || !hasil.data) return hasil.ok ? { ok: false as const, pesan: PESAN_GANGGUAN } : hasil;
    gantiToken(hasil.token);
    setAdminAktif(null);
    setPelangganAktif(hasil.data);
    const muat = await muatDariServer(hasil.token);
    if (muat.ok) {
      terapkan(muat.cuplikan);
      setGalatMuat("");
    } else if (muat.kode !== "sesi") {
      setGalatMuat(muat.pesan);
    }
    return hasil;
  }, [gantiToken, terapkan]);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const hasil = await loginAdminDiServer(email, password);
    if (!hasil.ok || !hasil.token || !hasil.data) return hasil.ok ? { ok: false as const, pesan: PESAN_GANGGUAN } : hasil;
    gantiToken(hasil.token);
    setPelangganAktif(null);
    setAdminAktif(hasil.data);
    const muat = await muatDariServer(hasil.token);
    if (muat.ok) {
      terapkan(muat.cuplikan);
      setGalatMuat("");
    } else if (muat.kode !== "sesi") {
      setGalatMuat(muat.pesan);
    }
    return hasil;
  }, [gantiToken, terapkan]);

  const keluar = useCallback(async () => {
    const sekarang = tokenRef.current;
    if (sekarang) void keluarDiServer(sekarang);
    gantiToken(null);
    reset();
    setGalatMuat("");
  }, [gantiToken, reset]);

  const setujuiPendaftaran = useCallback(async (id: string) => {
    const sekarang = tokenRef.current;
    if (!sekarang) return { ok: false as const, pesan: "Sesi tidak berlaku.", kode: "sesi" };
    const hasil = await setujuiDiServer(sekarang, id);
    lepasJikaSesiHilang(hasil.kode);
    if (hasil.ok) await segarkan();
    return hasil;
  }, [lepasJikaSesiHilang, segarkan]);

  const tolakPendaftaran = useCallback(async (id: string, alasan: string) => {
    const sekarang = tokenRef.current;
    if (!sekarang) return { ok: false as const, pesan: "Sesi tidak berlaku.", kode: "sesi" };
    const hasil = await tolakDiServer(sekarang, id, alasan);
    lepasJikaSesiHilang(hasil.kode);
    if (hasil.ok) await segarkan();
    return hasil;
  }, [lepasJikaSesiHilang, segarkan]);

  const kirimLaporan = useCallback(async (input: InputLaporan) => {
    const sekarang = tokenRef.current;
    if (!sekarang) return { ok: false as const, pesan: "Sesi tidak berlaku.", kode: "sesi" };
    const hasil = await kirimDiServer(sekarang, input);
    lepasJikaSesiHilang(hasil.kode);
    if (hasil.ok) await segarkan();
    return hasil;
  }, [lepasJikaSesiHilang, segarkan]);

  const perbaruiStatus = useCallback(async (
    nomorTiket: string,
    status: StatusLaporan,
    catatan: string,
    opsi?: { gangguanKoneksi?: boolean },
  ) => {
    const sekarang = tokenRef.current;
    if (!sekarang) return { ok: false as const, pesan: "Sesi tidak berlaku.", kode: "sesi" };
    const hasil = await perbaruiDiServer(sekarang, nomorTiket, status, catatan, opsi);
    lepasJikaSesiHilang(hasil.kode);
    if (hasil.ok) await segarkan();
    return hasil;
  }, [lepasJikaSesiHilang, segarkan]);

  const kosongkanSemua = useCallback(async () => {
    const sekarang = tokenRef.current;
    if (!sekarang) return { ok: false as const, pesan: "Sesi tidak berlaku.", kode: "sesi" };
    const hasil = await kosongkanDiServer(sekarang);
    if (hasil.ok || hasil.kode === "sesi") {
      gantiToken(null);
      reset();
      setGalatMuat("");
    }
    return hasil;
  }, [gantiToken, reset]);

  const nilai = useMemo<KonteksSistem>(() => ({
    siap, galatMuat, data, pelangganAktif, adminAktif, gangguan, setGangguan, segarkan,
    daftarPelanggan, loginPelanggan, loginAdmin, keluar, setujuiPendaftaran, tolakPendaftaran,
    kirimLaporan, perbaruiStatus, kosongkanSemua,
  }), [
    siap, galatMuat, data, pelangganAktif, adminAktif, gangguan, setGangguan, segarkan,
    daftarPelanggan, loginPelanggan, loginAdmin, keluar, setujuiPendaftaran, tolakPendaftaran,
    kirimLaporan, perbaruiStatus, kosongkanSemua,
  ]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useSistem() {
  const k = useContext(Konteks);
  if (!k) throw new Error("useSistem harus dipakai di dalam PenyediaSistem");
  return k;
}
