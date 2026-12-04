"use client";

import { useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { daftarLaporan, detailLaporan, PESAN_DASHBOARD_KOSONG, perbaruiStatus } from "@/lib/sistem";
import { bacaGangguan, simpanGangguan } from "@/lib/demo";
import { formatWaktu, JudulHalaman, KepalaPanel, Kolom, Kosong, Lencana } from "@/components/UI";
import { SEMUA_STATUS_LAPORAN, StatusLaporan } from "@/lib/types";

// UC-05 Lihat Dashboard Kendala + UC-06 Perbarui Status Laporan
export default function HalamanDashboard() {
  const { st } = useSistem();
  const [dipilih, setDipilih] = useState<string | null>(null);
  const semua = daftarLaporan(st); // UC-05 langkah 2: baca D3

  return (
    <>
      <JudulHalaman uc="UC-05 Lihat Dashboard Kendala · UC-06 Perbarui Status Laporan" judul="Dashboard kendala"
        deskripsi="Pantau laporan kendala dari semua pelanggan UMKM dan perbarui status penanganannya." />

      {semua.length === 0 ? (
        // UC-05 alur 2a
        <Kosong judul={PESAN_DASHBOARD_KOSONG} />
      ) : (
        <div className="grid-2">
          <section className="panel flush">
            <KepalaPanel judul="Daftar laporan" sub={`${semua.length} tiket di D3`} />
            <div className="tabel-wadah" style={{ marginTop: 14 }}>
              <table className="tabel">
                <thead><tr><th>Tiket</th><th>Toko</th><th className="sembunyi-hp">Kategori</th><th>Status</th></tr></thead>
                <tbody>
                  {semua.map((l) => (
                    <tr key={l.nomorTiket} className="bisa-klik" aria-selected={l.nomorTiket === dipilih} onClick={() => setDipilih(l.nomorTiket)}>
                      <td className="nowrap"><b className="num">{l.nomorTiket}</b><span className="sub">{formatWaktu(l.dibuatPada)}</span></td>
                      <td>{l.namaToko}</td>
                      <td className="sembunyi-hp">{l.kategori}</td>
                      <td className="nowrap"><Lencana status={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="panel lekat">
            {dipilih ? (
              <Detail key={dipilih} nomorTiket={dipilih} />
            ) : (
              <Kosong judul="Belum ada tiket dipilih" isi="Pilih salah satu tiket untuk melihat rincian dan memperbarui statusnya." />
            )}
          </section>
        </div>
      )}
    </>
  );
}

function Detail({ nomorTiket }: { nomorTiket: string }) {
  const { st, segarkan } = useSistem();
  const l = detailLaporan(st, nomorTiket); // UC-05 langkah 4 / UC-06 langkah 2
  const [status, setStatus] = useState<StatusLaporan>(l?.status ?? "Menunggu");
  const [catatan, setCatatan] = useState(l?.catatan ?? "");
  const [hasil, setHasil] = useState<{ ok: boolean; pesan: string } | null>(null);
  const gangguan = bacaGangguan(st);

  if (!l) return <Kosong judul="Tiket tidak ditemukan" />;

  function simpan() {
    // UC-06 langkah 4–5, alur 5a bila gangguan koneksi
    const h = perbaruiStatus(st, nomorTiket, status, catatan, { gangguanKoneksi: gangguan });
    setHasil(h);
    if (h.ok) segarkan();
  }

  return (
    <>
      <KepalaPanel judul={l.nomorTiket} aksi={<Lencana status={l.status} />} />
      <dl className="rincian">
        <dt>Toko</dt><dd>{l.namaToko}</dd>
        <dt>Kategori</dt><dd>{l.kategori}</dd>
        <dt>Kronologi</dt><dd>{l.deskripsi}</dd>
        <dt>Bukti</dt><dd>{l.bukti ?? "–"}</dd>
        <dt>Dikirim</dt><dd>{formatWaktu(l.dibuatPada)}</dd>
        <dt>Catatan</dt><dd>{l.catatan ?? "–"}</dd>
      </dl>

      <hr className="pemisah" />
      <h2 style={{ fontSize: 19, marginBottom: 12 }}>Perbarui status</h2>
      {hasil && <div className={`note ${hasil.ok ? "ok" : "gagal"}`} role="status" style={{ marginBottom: 14 }}>{hasil.pesan}</div>}
      <div className="form">
        <Kolom id="status" label="Status penanganan">
          <select id="status" className="select" value={status} onChange={(e) => setStatus(e.target.value as StatusLaporan)}>
            {SEMUA_STATUS_LAPORAN.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Kolom>
        <Kolom id="catatan" label="Catatan penyelesaian" bantu="(jika diperlukan)">
          <textarea id="catatan" className="textarea" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
        </Kolom>
      </div>
      <div className="baris-aksi">
        <label className="saklar">
          <input type="checkbox" checked={gangguan} onChange={(e) => { simpanGangguan(st, e.target.checked); segarkan(); }} />
          Demo: gangguan koneksi
        </label>
        <div className="kanan">
          <button type="button" className="btn" onClick={simpan}>{hasil && !hasil.ok ? "Simpan ulang" : "Simpan pembaruan"}</button>
        </div>
      </div>
    </>
  );
}
