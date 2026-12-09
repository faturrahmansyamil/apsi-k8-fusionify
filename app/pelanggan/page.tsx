"use client";

import Link from "next/link";
import { useSistem } from "@/lib/useSistem";
import { daftarLaporanPelanggan } from "@/lib/sistem";
import { formatWaktu, JudulHalaman, KepalaPanel, Kosong, Lencana } from "@/components/UI";

// Beranda pelanggan (UC-08 langkah 6). Hanya menampilkan data milik pelanggan yang masuk.
export default function BerandaPelanggan() {
  const { st, pelangganAktif } = useSistem();
  if (!pelangganAktif) return null;

  const milik = daftarLaporanPelanggan(st, pelangganAktif.id);
  const jumlah = (s: string) => milik.filter((l) => l.status === s).length;

  return (
    <>
      <JudulHalaman
        judul={`Halo, ${pelangganAktif.namaToko}`}
        deskripsi="Ringkasan laporan kendala toko Anda."
        aksi={<Link className="btn" href="/pelanggan/laporan">Kirim laporan</Link>}
      />

      <section className="kpis" aria-label="Ringkasan laporan Anda">
        <Link className="kpi biru" href="/pelanggan/riwayat"><span className="lab">Total laporan</span><span className="v">{milik.length}</span></Link>
        <Link className="kpi" href="/pelanggan/riwayat"><span className="lab">Menunggu</span><span className="v">{jumlah("Menunggu")}</span></Link>
        <Link className="kpi" href="/pelanggan/riwayat"><span className="lab">Diproses</span><span className="v">{jumlah("Diproses")}</span></Link>
        <Link className="kpi" href="/pelanggan/riwayat"><span className="lab">Selesai</span><span className="v">{jumlah("Selesai")}</span></Link>
      </section>

      <div className="grid-sama">
        <section className="panel">
          <KepalaPanel judul="Laporan terbaru" sub="Status terkini tiga laporan terakhir"
            aksi={<Link className="btn ghost sm" href="/pelanggan/riwayat">Lihat semua</Link>} />
          {milik.length === 0 ? (
            <Kosong judul="Belum ada laporan kendala" isi="Laporan yang Anda kirim akan tampil di sini." />
          ) : (
            <ul className="daftar">
              {milik.slice(0, 3).map((l) => (
                <li key={l.nomorTiket}>
                  <div className="teks">
                    <b className="num">{l.nomorTiket}</b> · {l.kategori}
                    <div className="kecil">Diperbarui {formatWaktu(l.diperbaruiPada)}</div>
                  </div>
                  <Lencana status={l.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <KepalaPanel judul="Belajar memakai bot" sub="Panduan interaktif dan video tutorial"
            aksi={<Link className="btn ghost sm" href="/pelanggan/panduan">Buka panduan</Link>} />
          <dl className="rincian">
            <dt>Toko</dt><dd>{pelangganAktif.namaToko}</dd>
            <dt>Email</dt><dd>{pelangganAktif.email}</dd>
            <dt>Kontak</dt><dd>{pelangganAktif.kontak}</dd>
            <dt>Aktif sejak</dt><dd>{formatWaktu(pelangganAktif.aktifSejak)}</dd>
          </dl>
        </section>
      </div>
    </>
  );
}
