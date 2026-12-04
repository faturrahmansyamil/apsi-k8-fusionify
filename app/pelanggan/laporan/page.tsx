"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { InputLaporan, KATEGORI_KENDALA, kirimLaporan } from "@/lib/sistem";
import { JudulHalaman, Kolom, Lencana } from "@/components/UI";
import { LaporanKendala } from "@/lib/types";

const KOSONG: InputLaporan = { kategori: "", deskripsi: "", bukti: "" };

// UC-04 Kirim Laporan Kendala
export default function HalamanLaporan() {
  const { st, pelangganAktif, segarkan } = useSistem();
  const [form, setForm] = useState<InputLaporan>(KOSONG);
  const [kolom, setKolom] = useState<Record<string, string>>({});
  const [gagal, setGagal] = useState("");
  const [berhasil, setBerhasil] = useState<{ pesan: string; data: LaporanKendala } | null>(null);
  const [kunciFile, setKunciFile] = useState(0);

  function kirim(e: FormEvent) {
    e.preventDefault(); // langkah 4
    if (!pelangganAktif) return;
    const h = kirimLaporan(st, pelangganAktif.id, form); // langkah 5–6
    if (!h.ok) {
      setKolom(h.kolom ?? {}); // alur 5a: tidak disimpan ke D3
      setGagal(h.pesan);
      setBerhasil(null);
      return;
    }
    setKolom({});
    setGagal("");
    setBerhasil({ pesan: h.pesan, data: h.data });
    setForm(KOSONG);
    setKunciFile((k) => k + 1);
    segarkan();
  }

  return (
    <div className="form-sempit" style={{ display: "grid", gap: 22 }}>
      <JudulHalaman uc="UC-04 Kirim Laporan Kendala" judul="Laporan kendala"
        deskripsi="Sampaikan kendala pada bot secara terstruktur. Setelah terkirim, Anda mendapat nomor tiket." />

      {berhasil && (
        <div className="note ok" role="status">
          {berhasil.pesan} · <Lencana status={berhasil.data.status} />{" "}
          <Link href="/pelanggan/riwayat">Pantau di Riwayat Laporan</Link>
        </div>
      )}
      {gagal && <div className="note gagal" role="alert">{gagal}. Lengkapi kolom yang ditandai lalu kirim ulang.</div>}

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
            onChange={(e) => { const v = e.target.files?.[0]?.name ?? ""; setForm((f) => ({ ...f, bukti: v })); }} />
        </Kolom>
        <p className="kecil">Pada draft ini hanya nama file bukti yang disimpan, filenya belum diunggah.</p>
        <div className="baris-aksi" style={{ marginTop: 4 }}>
          <span />
          <div className="kanan">
            <button type="submit" className="btn">{gagal ? "Kirim ulang" : "Kirim laporan"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
