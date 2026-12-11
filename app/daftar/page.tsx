"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { InputPendaftaran } from "@/lib/sistem";
import { JudulHalaman, Kolom, Lencana } from "@/components/UI";
import { Pendaftaran } from "@/lib/types";

const KOSONG: InputPendaftaran = { namaToko: "", kontak: "", email: "", password: "", botTokenTelegram: "", nomorWhatsApp: "" };

// UC-01 Daftar Pelanggan (revisi: langkah 3 ditambah email dan password)
export default function HalamanDaftar() {
  const { siap, daftarPelanggan } = useSistem();
  const [form, setForm] = useState<InputPendaftaran>(KOSONG);
  const [kolom, setKolom] = useState<Record<string, string>>({});
  const [gagal, setGagal] = useState("");
  const [proses, setProses] = useState(false);
  const [berhasil, setBerhasil] = useState<{ pesan: string; data: Pendaftaran } | null>(null);

  const ubah = (k: keyof InputPendaftaran) => (e: { target: { value: string } }) => {
    const nilai = e.target.value;
    setForm((f) => ({ ...f, [k]: nilai }));
    // Tanda salah hilang saat kolom diisi; bot token dan nomor WhatsApp saling menggantikan.
    const pasangan = k === "botTokenTelegram" || k === "nomorWhatsApp" ? ["botTokenTelegram", "nomorWhatsApp"] : [k];
    setKolom((kl) => ({ ...kl, ...Object.fromEntries(pasangan.map((x) => [x, ""])) }));
  };

  const sedangKirim = useRef(false); // cegah kirim dobel saat password masih di-hash

  async function kirim(e: FormEvent) {
    e.preventDefault(); // langkah 4: tekan tombol kirim
    if (sedangKirim.current) return;
    sedangKirim.current = true;
    setProses(true);
    const h = await daftarPelanggan(form); // langkah 5 (validasi) dan 6 (simpan)
    sedangKirim.current = false;
    setProses(false);
    if (!h.ok) {
      setKolom(h.kolom ?? {}); // alur 5a: tandai kolom, data tidak masuk D1
      setGagal(h.pesan);
      setBerhasil(null);
      return;
    }
    setKolom({});
    setGagal("");
    setBerhasil({ pesan: h.pesan, data: h.data });
    setForm(KOSONG);
  }

  if (!siap) return <p className="kecil">Memuat…</p>;

  const isian = (k: keyof InputPendaftaran, tipe = "text", auto?: string) => (
    <input id={k} className="input" type={tipe} autoComplete={auto} value={form[k]} onChange={ubah(k)}
      aria-invalid={!!kolom[k]} aria-describedby={kolom[k] ? `${k}-salah` : undefined} />
  );

  return (
    <div className="form-sempit" style={{ display: "grid", gap: 22 }}>
      <JudulHalaman judul="Daftar pelanggan"
        deskripsi="Isi data toko untuk mendaftar layanan bot Fusionify. Data akan diverifikasi Owner/Admin sebelum akun bisa dipakai." />

      {berhasil && (
        <div className="note ok" role="status">
          {berhasil.pesan} ID pendaftaran: <b>{berhasil.data.id}</b> · <Lencana status={berhasil.data.status} />
          <br />Setelah terverifikasi, masuk memakai email dan password yang Anda daftarkan.
        </div>
      )}
      {gagal && (
        <div className="note gagal" role="alert">
          {gagal}{Object.keys(kolom).length > 0 ? ". Lengkapi kolom yang ditandai lalu kirim ulang." : ""}
        </div>
      )}

      <form className="panel" onSubmit={kirim} noValidate>
        <div className="form-grid">
          <Kolom id="namaToko" label="Nama toko" salah={kolom.namaToko}>{isian("namaToko", "text", "organization")}</Kolom>
          <Kolom id="kontak" label="Kontak" bantu="(nomor yang bisa dihubungi)" salah={kolom.kontak}>{isian("kontak", "tel", "tel")}</Kolom>
          <Kolom id="email" label="Email" bantu="(dipakai untuk masuk)" salah={kolom.email}>{isian("email", "email", "email")}</Kolom>
          <Kolom id="password" label="Password" salah={kolom.password}>{isian("password", "password", "new-password")}</Kolom>
          <Kolom id="botTokenTelegram" label="Bot token Telegram" bantu="(isi ini atau nomor WhatsApp)" salah={kolom.botTokenTelegram}>{isian("botTokenTelegram")}</Kolom>
          <Kolom id="nomorWhatsApp" label="Nomor WhatsApp bot" bantu="(isi ini atau bot token Telegram)" salah={kolom.nomorWhatsApp}>{isian("nomorWhatsApp", "tel")}</Kolom>
        </div>
        <div className="baris-aksi">
          <span className="kecil">Sudah punya akun? <Link href="/masuk">Masuk</Link></span>
          <div className="kanan">
            <button type="submit" className="btn" disabled={proses}>{proses ? "Mengirim…" : gagal ? "Kirim ulang" : "Kirim pendaftaran"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
