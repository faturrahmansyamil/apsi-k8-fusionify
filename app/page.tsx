"use client";

import Link from "next/link";
import { useSistem } from "@/lib/useSistem";

// Beranda publik untuk tamu dan pelanggan. Sengaja tanpa tautan ke halaman Owner/Admin.
export default function Beranda() {
  const { siap, pelangganAktif } = useSistem();

  return (
    <>
      <section className="hero">
        <span className="kicker">Selamat datang di Fusionify Digital Store</span>
        <h1>
          Sistem Pendaftaran dan <span className="biru">Penanganan Kendala Pelanggan</span><span className="titik">.</span>
        </h1>
        <p className="lead">
          Daftar sekali, pelajari cara memakai bot, dan laporkan kendala tanpa harus menunggu ditanya.
        </p>
        <div className="tombol-hero">
          {siap && pelangganAktif ? (
            <Link className="btn" href="/pelanggan">Buka beranda pelanggan</Link>
          ) : (
            <>
              <Link className="btn" href="/daftar">Daftar sekarang</Link>
              <Link className="btn ghost" href="/masuk">Sudah punya akun? Masuk</Link>
            </>
          )}
        </div>
      </section>

      <section className="fitur" aria-label="Yang bisa dilakukan pelanggan">
        <div className="panel">
          <span className="jenis">Pusat Panduan</span>
          <h3>Pelajari bot</h3>
          <p>Panduan interaktif dan video tutorial cara mengoperasikan bot.</p>
        </div>
        <div className="panel">
          <span className="jenis">Laporan Kendala</span>
          <h3>Laporkan kendala</h3>
          <p>Kirim kendala terstruktur, misalnya payment gateway atau produk terkirim ganda, dan dapat nomor tiket.</p>
        </div>
        <div className="panel">
          <span className="jenis">Riwayat Laporan</span>
          <h3>Pantau status</h3>
          <p>Lihat apakah laporan Anda masih Menunggu, sedang Diproses, atau sudah Selesai.</p>
        </div>
      </section>

      <section className="panel" aria-label="Cara mulai">
        <h2 style={{ fontSize: 26, marginBottom: 16 }}>Cara mulai<span className="titik">.</span></h2>
        <ol className="langkah">
          <li>Isi formulir pendaftaran: nama toko, kontak, email, password, dan bot token Telegram atau nomor WhatsApp.</li>
          <li>Tunggu Owner/Admin memverifikasi pendaftaran Anda.</li>
          <li>Setelah terverifikasi, masuk memakai email dan password yang didaftarkan.</li>
        </ol>
      </section>
    </>
  );
}
