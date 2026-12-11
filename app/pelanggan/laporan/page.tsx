"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { InputLaporan, KATEGORI_KENDALA } from "@/lib/sistem";
import { JudulHalaman, Kolom, Lencana } from "@/components/UI";
import { LaporanKendala } from "@/lib/types";
import { siapkanBukti } from "@/lib/bukti";

const KOSONG: InputLaporan = { kategori: "", deskripsi: "", bukti: "", buktiData: "" };

// UC-04 Kirim Laporan Kendala
export default function HalamanLaporan() {
  const { pelangganAktif, kirimLaporan } = useSistem();
  const [form, setForm] = useState<InputLaporan>(KOSONG);
  const [kolom, setKolom] = useState<Record<string, string>>({});
  const [gagal, setGagal] = useState("");
  const [berhasil, setBerhasil] = useState<{ pesan: string; data: LaporanKendala } | null>(null);
  const [kunciFile, setKunciFile] = useState(0);
  const [infoBukti, setInfoBukti] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [siapkanFile, setSiapkanFile] = useState(false);
  const [proses, setProses] = useState(false);

  async function pilihFile(file: File | undefined) {
    if (!file) {
      setForm((f) => ({ ...f, bukti: "", buktiData: "" }));
      setInfoBukti(null);
      return;
    }
    setSiapkanFile(true);
    const h = await siapkanBukti(file);
    setSiapkanFile(false);
    if (!h.ok) {
      setForm((f) => ({ ...f, bukti: "", buktiData: "" }));
      setInfoBukti({ ok: false, pesan: h.pesan });
      setKunciFile((k) => k + 1); // kosongkan pilihan file yang ditolak
      return;
    }
    setForm((f) => ({ ...f, bukti: h.nama, buktiData: h.data }));
    setInfoBukti({ ok: true, pesan: `${h.nama} siap dilampirkan.` });
  }

  async function kirim(e: FormEvent) {
    e.preventDefault(); // langkah 4
    if (!pelangganAktif || siapkanFile || proses) return;
    setProses(true);
    const h = await kirimLaporan(form); // langkah 5–6
    setProses(false);
    if (!h.ok) {
      setKolom(h.kolom ?? {}); // alur 5a: tidak disimpan
      setGagal(h.pesan);
      setBerhasil(null);
      return;
    }
    setKolom({});
    setGagal("");
    setBerhasil({ pesan: h.pesan, data: h.data });
    setForm(KOSONG);
    setInfoBukti(null);
    setKunciFile((k) => k + 1);
  }

  return (
    <div className="form-sempit" style={{ display: "grid", gap: 22 }}>
      <JudulHalaman judul="Laporan kendala"
        deskripsi="Sampaikan kendala pada bot secara terstruktur. Setelah terkirim, Anda mendapat nomor tiket." />

      {berhasil && (
        <div className="note ok" role="status">
          {berhasil.pesan} · <Lencana status={berhasil.data.status} />{" "}
          <Link href="/pelanggan/riwayat">Pantau di Riwayat Laporan</Link>
        </div>
      )}
      {gagal && (
        <div className="note gagal" role="alert">
          {gagal}{Object.keys(kolom).length > 0 ? ". Lengkapi kolom yang ditandai lalu kirim ulang." : ""}
        </div>
      )}

      <form className="panel form" onSubmit={kirim} noValidate>
        <Kolom id="kategori" label="Kategori masalah" salah={kolom.kategori}>
          <select id="kategori" className="select" value={form.kategori} aria-invalid={!!kolom.kategori}
            onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, kategori: v })); }}>
            <option value="">Pilih kategori</option>
            {KATEGORI_KENDALA.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </Kolom>
        <Kolom id="deskripsi" label="Deskripsi kronologi" salah={kolom.deskripsi}>
          <textarea id="deskripsi" className="textarea" value={form.deskripsi} aria-invalid={!!kolom.deskripsi}
            onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, deskripsi: v })); }} />
        </Kolom>
        <Kolom id="bukti" label="Bukti pendukung" bantu="(opsional, misal tangkapan layar)">
          <input id="bukti" key={kunciFile} className="input" type="file" accept="image/*,.pdf"
            onChange={(e) => pilihFile(e.target.files?.[0])} />
        </Kolom>
        {infoBukti && <p className={`kecil ${infoBukti.ok ? "info-ok" : "info-gagal"}`} role="status">{infoBukti.pesan}</p>}
        {form.buktiData?.startsWith("data:image/") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pratinjau-bukti" src={form.buktiData} alt="Pratinjau bukti" />
        )}
        <p className="kecil">Gambar diperkecil otomatis sebelum disimpan. File PDF maksimal 1 MB.</p>
        <div className="baris-aksi" style={{ marginTop: 4 }}>
          <span />
          <div className="kanan">
            <button type="submit" className="btn" disabled={siapkanFile || proses}>{siapkanFile ? "Menyiapkan bukti…" : proses ? "Mengirim…" : gagal ? "Kirim ulang" : "Kirim laporan"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
