"use client";

import { useSistem } from "@/lib/useSistem";
import { bacaNotifikasi } from "@/lib/sistem";
import { formatWaktu, JudulHalaman, Kosong } from "./UI";

// Simulasi aliran keluar ke Pelanggan UMKM (UC-02). Bukan data store di DFD.
// Pelanggan hanya melihat notifikasi miliknya; Owner/Admin melihat log semua pesan yang dikirim.
export function DaftarNotifikasi({ peran }: { peran: "pelanggan" | "admin" }) {
  const { st, pelangganAktif } = useSistem();
  const semua = bacaNotifikasi(st);
  const tampil = peran === "admin" ? semua : semua.filter((n) => n.idPendaftaran === pelangganAktif?.idPendaftaran);

  return (
    <>
      <JudulHalaman
        uc="Simulasi · UC-02"
        judul={peran === "admin" ? "Log notifikasi terkirim" : "Notifikasi Anda"}
        deskripsi="Di sistem nyata, info verifikasi dikirim ke kontak pelanggan. Di draft ini pesannya hanya dicatat di sini."
      />
      {tampil.length === 0 ? (
        <Kosong judul="Belum ada notifikasi" />
      ) : (
        <section className="panel">
          <ul className="daftar">
            {tampil.map((n) => (
              <li key={n.id}>
                <div className="teks">
                  <b>{n.judul}</b>
                  <div className="kecil">Ke {n.namaToko} ({n.tujuan}) · {formatWaktu(n.waktu)}</div>
                  <p style={{ color: "var(--ink-2)", marginTop: 6 }}>{n.isi}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
