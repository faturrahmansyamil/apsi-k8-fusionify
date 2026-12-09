"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { bacaD2, daftarLaporan, daftarPendaftaranBaru } from "@/lib/sistem";
import { bacaGangguan, kosongkanSemua, simpanGangguan } from "@/lib/demo";
import { formatWaktu, JudulHalaman, KepalaPanel, Kosong, Lencana } from "@/components/UI";

// Beranda Owner/Admin (UC-09 langkah 6). Ringkasan D1, D2, D3 untuk pengelola.
export default function BerandaAdmin() {
  const { st, adminAktif, segarkan, setSesi } = useSistem();
  const router = useRouter();
  const [yakinKosongkan, setYakinKosongkan] = useState(false);
  if (!adminAktif) return null;

  const baru = daftarPendaftaranBaru(st);
  const laporan = daftarLaporan(st);
  const jumlah = (s: string) => laporan.filter((l) => l.status === s).length;
  const gangguan = bacaGangguan(st);

  async function kosongkan() {
    await kosongkanSemua(st);
    setSesi(null);
    router.push("/admin/masuk");
  }

  return (
    <>
      <JudulHalaman
        judul={`Halo, ${adminAktif.nama}`}
        deskripsi="Ringkasan pendaftaran dan laporan kendala yang perlu ditangani."
        aksi={<Link className="btn" href="/admin/dashboard">Buka Dashboard Kendala</Link>}
      />

      <section className="kpis" aria-label="Ringkasan">
        <Link className="kpi biru" href="/admin/verifikasi"><span className="lab">Menunggu verifikasi</span><span className="v">{baru.length}</span></Link>
        <Link className="kpi" href="/admin/verifikasi#riwayat"><span className="lab">Pelanggan aktif</span><span className="v">{bacaD2(st).length}</span></Link>
        <Link className="kpi" href="/admin/dashboard?status=Menunggu"><span className="lab">Laporan menunggu</span><span className="v">{jumlah("Menunggu")}</span></Link>
        <Link className="kpi" href="/admin/dashboard?status=Diproses"><span className="lab">Laporan diproses</span><span className="v">{jumlah("Diproses")}</span></Link>
      </section>

      <div className="grid-sama">
        <section className="panel">
          <KepalaPanel judul="Pendaftaran baru" sub={`${baru.length} menunggu verifikasi`}
            aksi={<Link className="btn ghost sm" href="/admin/verifikasi">Verifikasi</Link>} />
          {baru.length === 0 ? (
            <Kosong judul="Tidak ada pendaftaran baru" />
          ) : (
            <ul className="daftar">
              {baru.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <div className="teks"><b>{p.namaToko}</b><div className="kecil">{p.id} · {formatWaktu(p.dibuatPada)}</div></div>
                  <Lencana status={p.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <KepalaPanel judul="Laporan terbaru" sub={`${laporan.length} tiket`}
            aksi={<Link className="btn ghost sm" href="/admin/dashboard">Lihat semua</Link>} />
          {laporan.length === 0 ? (
            <Kosong judul="Belum ada laporan kendala" />
          ) : (
            <ul className="daftar">
              {laporan.slice(0, 5).map((l) => (
                <li key={l.nomorTiket}>
                  <div className="teks"><b className="num">{l.nomorTiket}</b> · {l.namaToko}<div className="kecil">{l.kategori}</div></div>
                  <Lencana status={l.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <KepalaPanel judul="Panel demo" sub="Untuk presentasi dan video, bukan bagian dari UC"
          aksi={
            yakinKosongkan ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn ghost sm" onClick={() => setYakinKosongkan(false)}>Batal</button>
                <button type="button" className="btn bahaya sm" onClick={kosongkan}>Ya, hapus semua data</button>
              </div>
            ) : (
              <button type="button" className="btn bahaya sm" onClick={() => setYakinKosongkan(true)}>Kosongkan semua data</button>
            )
          } />
        {yakinKosongkan && (
          <div className="note warn" style={{ marginBottom: 14 }}>
            Semua pendaftaran, pelanggan, laporan, notifikasi, dan sesi di browser ini akan dihapus dan tidak bisa dikembalikan. Akun admin contoh dibuat ulang.
          </div>
        )}
        <label className="saklar">
          <input type="checkbox" checked={gangguan} onChange={(e) => { simpanGangguan(st, e.target.checked); segarkan(); }} />
          Simulasi gangguan koneksi saat menyimpan status laporan (khusus pengujian, mati sendiri setelah satu kali dipakai)
        </label>
      </section>
    </>
  );
}
