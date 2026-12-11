// Struktur data mengikuti Subbagian 1 (Daftar Spesifikasi Data Store) di Laporan 5,
// ditambah data login (UC-01 revisi, UC-08, UC-09) dan D4 Data Admin.

export type StatusPendaftaran = "Menunggu Verifikasi" | "Terverifikasi" | "Ditolak";
export type StatusLaporan = "Menunggu" | "Diproses" | "Selesai";

export const SEMUA_STATUS_LAPORAN: StatusLaporan[] = ["Menunggu", "Diproses", "Selesai"];

/**
 * Password tidak pernah disimpan apa adanya.
 * Di tes (penyimpanan memori) yang tersimpan hash PBKDF2 dan garam.
 * Di aplikasi, hash bcrypt dibuat di Postgres dan tidak dikirim ke browser,
 * jadi kedua kolom ini kosong pada data yang datang dari server.
 */
export interface DataLogin {
  email: string;
  hashPassword?: string;
  garam?: string;
}

/** D1 – Data Pendaftaran */
export interface Pendaftaran extends DataLogin {
  id: string;
  namaToko: string;
  kontak: string;
  botTokenTelegram: string;
  nomorWhatsApp: string;
  status: StatusPendaftaran;
  alasanPenolakan?: string;
  dibuatPada: string;
  diperbaruiPada: string;
}

/** D2 – Data Pelanggan (hanya pendaftaran yang sudah Terverifikasi). Dipakai login pelanggan (UC-08). */
export interface Pelanggan extends DataLogin {
  id: string;
  idPendaftaran: string;
  namaToko: string;
  kontak: string;
  botTokenTelegram: string;
  nomorWhatsApp: string;
  aktifSejak: string;
}

/** D3 – Data Laporan Kendala */
export interface LaporanKendala {
  nomorTiket: string;
  idPelanggan: string;
  namaToko: string;
  kategori: string;
  deskripsi: string;
  bukti?: string;
  /** Isi file bukti (gambar diperkecil atau PDF kecil) dalam bentuk data URL. */
  buktiData?: string;
  status: StatusLaporan;
  catatan?: string;
  dibuatPada: string;
  diperbaruiPada: string;
}

/** D4 – Data Admin. Akun Owner/Admin dibuat langsung di sistem, tidak lewat UC-01. Dipakai login admin (UC-09). */
export interface Admin extends DataLogin {
  id: string;
  nama: string;
  dibuatPada: string;
}

/**
 * Bukan data store di DFD. Ini hanya simulasi aliran keluar
 * "Informasi ... ke Pelanggan UMKM" (di dunia nyata dikirim ke kontak pelanggan).
 */
export interface NotifikasiSimulasi {
  id: string;
  idPendaftaran: string;
  tujuan: string;
  namaToko: string;
  judul: string;
  isi: string;
  waktu: string;
}

export type Hasil<T> =
  | { ok: true; data: T; pesan: string }
  | { ok: false; pesan: string; kolom?: Record<string, string> };
