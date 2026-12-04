"use client";

import Link from "next/link";
import { useSistem } from "@/lib/useSistem";
import { daftarLaporanPelanggan, PESAN_DASHBOARD_KOSONG } from "@/lib/sistem";
import { formatWaktu, JudulHalaman, KepalaPanel, Kosong, Lencana } from "@/components/UI";

// UC-07 Lihat Status Laporan. Menu "Riwayat Laporan".
export default function HalamanRiwayat() {
  const { st, pelangganAktif } = useSistem();
  if (!pelangganAktif) return null;

  // Langkah 2: hanya laporan milik pelanggan ini dari D3.
  const milik = daftarLaporanPelanggan(st, pelangganAktif.id);

  return (
    <>
      <JudulHalaman uc="UC-07 Lihat Status Laporan" judul="Riwayat laporan"
        deskripsi="Perkembangan penanganan setiap laporan kendala yang pernah Anda kirim." />

      {milik.length === 0 ? (
        // Alur 2a
        <Kosong judul={PESAN_DASHBOARD_KOSONG} isi="Anda belum pernah mengirim laporan kendala."
          aksi={<Link className="btn" href="/pelanggan/laporan">Kirim laporan</Link>} />
      ) : (
        <section className="panel flush">
          <KepalaPanel judul="Laporan Anda" sub={`${milik.length} laporan`} />
          <div className="tabel-wadah" style={{ marginTop: 14 }}>
            <table className="tabel">
              <thead>
                <tr><th>Tiket</th><th>Kategori</th><th>Status</th><th className="sembunyi-hp">Catatan admin</th><th className="sembunyi-hp">Diperbarui</th></tr>
              </thead>
              <tbody>
                {milik.map((l) => (
                  <tr key={l.nomorTiket}>
                    <td className="nowrap"><b className="num">{l.nomorTiket}</b><span className="sub">{formatWaktu(l.dibuatPada)}</span></td>
                    <td>{l.kategori}</td>
                    <td className="nowrap"><Lencana status={l.status} /></td>
                    <td className="sembunyi-hp">{l.catatan ?? "–"}</td>
                    <td className="sembunyi-hp nowrap">{formatWaktu(l.diperbaruiPada)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
