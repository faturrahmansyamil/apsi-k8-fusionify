"use client";

import { useEffect, useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { laporanTerbaru, PESAN_DASHBOARD_KOSONG } from "@/lib/sistem";
import { formatWaktu, JudulHalaman, KepalaPanel, Kolom, Kosong, Lencana } from "@/components/UI";
import { SEMUA_STATUS_LAPORAN, StatusLaporan } from "@/lib/types";
import { BuktiLaporan } from "@/components/BuktiLaporan";

// UC-05 Lihat Dashboard Kendala + UC-06 Perbarui Status Laporan
export default function HalamanDashboard() {
  const { data } = useSistem();
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [saring, setSaring] = useState<StatusLaporan | "Semua">("Semua");
  const semua = laporanTerbaru(data.laporan); // UC-05 langkah 2: baca laporan
  const tampil = saring === "Semua" ? semua : semua.filter((l) => l.status === saring);

  // Kartu angka di beranda admin membuka halaman ini dengan ?status=... agar langsung tersaring.
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("status");
    if (s && (SEMUA_STATUS_LAPORAN as readonly string[]).includes(s)) setSaring(s as StatusLaporan);
  }, []);

  function gantiSaring(s: StatusLaporan | "Semua") {
    setSaring(s);
    const url = new URL(window.location.href);
    if (s === "Semua") url.searchParams.delete("status");
    else url.searchParams.set("status", s);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <JudulHalaman judul="Dashboard kendala"
        deskripsi="Pantau laporan kendala dari semua pelanggan UMKM dan perbarui status penanganannya." />

      {semua.length === 0 ? (
        // UC-05 alur 2a
        <Kosong judul={PESAN_DASHBOARD_KOSONG} />
      ) : (
        <div className="grid-2">
          <section className="panel flush">
            <KepalaPanel judul="Daftar laporan" sub={saring === "Semua" ? `${semua.length} tiket` : `${tampil.length} dari ${semua.length} tiket`} />
            <div className="saring" role="group" aria-label="Saring status laporan">
              {(["Semua", ...SEMUA_STATUS_LAPORAN] as const).map((s) => (
                <button key={s} type="button" className="saring-btn" aria-pressed={saring === s} onClick={() => gantiSaring(s)}>
                  {s} <span className="num">{s === "Semua" ? semua.length : semua.filter((l) => l.status === s).length}</span>
                </button>
              ))}
            </div>
            {tampil.length === 0 ? (
              <div style={{ padding: "0 20px 20px" }}><Kosong judul={`Tidak ada laporan berstatus ${saring}`} /></div>
            ) : (
            <div className="tabel-wadah" style={{ marginTop: 14 }}>
              <table className="tabel">
                <thead><tr><th>Tiket</th><th>Toko</th><th className="sembunyi-hp">Kategori</th><th>Status</th></tr></thead>
                <tbody>
                  {tampil.map((l) => (
                    <tr key={l.nomorTiket} className="bisa-klik" aria-selected={l.nomorTiket === dipilih} tabIndex={0}
                      onClick={() => setDipilih(l.nomorTiket)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDipilih(l.nomorTiket); } }}>
                      <td className="nowrap"><b className="num">{l.nomorTiket}</b><span className="sub">{formatWaktu(l.dibuatPada)}</span></td>
                      <td>{l.namaToko}</td>
                      <td className="sembunyi-hp">{l.kategori}</td>
                      <td className="nowrap"><Lencana status={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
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
  const { data, perbaruiStatus, gangguan, setGangguan } = useSistem();
  const l = data.laporan.find((item) => item.nomorTiket === nomorTiket); // UC-05 langkah 4 / UC-06 langkah 2
  const [status, setStatus] = useState<StatusLaporan>(l?.status ?? "Menunggu");
  const [catatan, setCatatan] = useState(l?.catatan ?? "");
  const [hasil, setHasil] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [proses, setProses] = useState(false);

  if (!l) return <Kosong judul="Tiket tidak ditemukan" />;

  async function simpan() {
    if (proses) return;
    setProses(true);
    // UC-06 langkah 4–5, alur 5a bila gangguan koneksi
    const h = await perbaruiStatus(nomorTiket, status, catatan, { gangguanKoneksi: gangguan });
    setHasil(h);
    // Simulasi hanya berlaku untuk satu kali simpan, supaya tidak ada yang terjebak gagal terus.
    if (gangguan) setGangguan(false);
    setProses(false);
  }

  return (
    <>
      <KepalaPanel judul={l.nomorTiket} aksi={<Lencana status={l.status} />} />
      <dl className="rincian">
        <dt>Toko</dt><dd>{l.namaToko}</dd>
        <dt>Kategori</dt><dd>{l.kategori}</dd>
        <dt>Kronologi</dt><dd>{l.deskripsi}</dd>
        <dt>Bukti</dt><dd><BuktiLaporan laporan={l} /></dd>
        <dt>Dikirim</dt><dd>{formatWaktu(l.dibuatPada)}</dd>
        <dt>Catatan</dt><dd>{l.catatan ?? "–"}</dd>
      </dl>

      <hr className="pemisah" />
      <h2 style={{ fontSize: 19, marginBottom: 12 }}>Perbarui status</h2>
      {gangguan && (
        <div className="note warn" style={{ marginBottom: 14 }}>
          Mode simulasi gangguan koneksi aktif: penyimpanan berikutnya akan sengaja gagal (menguji UC-06 alur 5a). Setelah itu mode ini mati sendiri.
        </div>
      )}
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
          <input type="checkbox" checked={gangguan} onChange={(e) => setGangguan(e.target.checked)} />
          Simulasi gangguan koneksi (khusus pengujian)
        </label>
        <div className="kanan">
          <button type="button" className="btn" onClick={simpan} disabled={proses}>{proses ? "Menyimpan…" : hasil && !hasil.ok ? "Simpan ulang" : "Simpan pembaruan"}</button>
        </div>
      </div>
    </>
  );
}
