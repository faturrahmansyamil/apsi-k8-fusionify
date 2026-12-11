// Logika use case untuk tes (penyimpanan memori).
// Aplikasi yang berjalan menyimpan data lewat RPC Supabase (lib/klien.ts), bukan lewat modul ini.

import { KUNCI, Penyimpanan, penyimpananTerganggu } from "./penyimpanan";
import { buatGaram, cocokPassword, hashPassword } from "./sandi";
import {
  Admin,
  Hasil,
  LaporanKendala,
  NotifikasiSimulasi,
  Pelanggan,
  Pendaftaran,
  SEMUA_STATUS_LAPORAN,
  StatusLaporan,
} from "./types";

const sekarang = () => new Date().toISOString();

function idBerikut(prefix: string, daftar: { id?: string; nomorTiket?: string }[]): string {
  const maks = daftar.reduce((m, x) => {
    const n = Number((x.id ?? x.nomorTiket ?? "").split("-")[1]);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `${prefix}-${String(maks + 1).padStart(4, "0")}`;
}

const isi = (s: string | undefined) => (s ?? "").trim();
const rapiEmail = (s: string | undefined) => isi(s).toLowerCase();
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Angka saja, 8–15 digit, boleh diawali "+". Spasi dan huruf tidak diterima.
const POLA_NOMOR = /^\+?\d{8,15}$/;

// ---------- baca data store ----------
export const bacaD1 = (st: Penyimpanan) => st.baca<Pendaftaran[]>(KUNCI.D1, []);
export const bacaD2 = (st: Penyimpanan) => st.baca<Pelanggan[]>(KUNCI.D2, []);
export const bacaD3 = (st: Penyimpanan) => st.baca<LaporanKendala[]>(KUNCI.D3, []);
export const bacaD4 = (st: Penyimpanan) => st.baca<Admin[]>(KUNCI.D4, []);
export const bacaNotifikasi = (st: Penyimpanan) => st.baca<NotifikasiSimulasi[]>(KUNCI.NOTIFIKASI, []);

/** Urutan tampilan, sama dengan yang dipakai halaman: terbaru di atas. */
export const pendaftaranMenunggu = (daftar: Pendaftaran[]) =>
  daftar.filter((p) => p.status === "Menunggu Verifikasi");
export const laporanTerbaru = (daftar: LaporanKendala[]) => [...daftar].reverse();
export const laporanPelanggan = (daftar: LaporanKendala[], idPelanggan: string) =>
  laporanTerbaru(daftar).filter((l) => l.idPelanggan === idPelanggan);

function kirimNotifikasi(st: Penyimpanan, idPendaftaran: string, tujuan: string, namaToko: string, judul: string, isiPesan: string) {
  const semua = bacaNotifikasi(st);
  const baru: NotifikasiSimulasi = {
    id: idBerikut("NTF", semua),
    idPendaftaran,
    tujuan,
    namaToko,
    judul,
    isi: isiPesan,
    waktu: sekarang(),
  };
  st.tulis(KUNCI.NOTIFIKASI, [baru, ...semua]);
}

// ---------- UC-01 Daftar Pelanggan (revisi: tambah email dan password) ----------
export interface InputPendaftaran {
  namaToko: string;
  kontak: string;
  email: string;
  password: string;
  botTokenTelegram: string;
  nomorWhatsApp: string;
}

export const PESAN_DAFTAR_GAGAL = "Pendaftaran gagal, data belum lengkap";
export const PESAN_DAFTAR_BERHASIL = "Pendaftaran berhasil dikirim dan menunggu verifikasi Owner/Admin.";

/** Email dianggap terpakai jika ada di D2, atau di D1 yang belum ditolak (yang ditolak boleh mengajukan ulang, UC-02 4a). */
export function emailTerpakai(st: Penyimpanan, email: string): boolean {
  const e = rapiEmail(email);
  return (
    bacaD2(st).some((p) => p.email === e) ||
    bacaD1(st).some((p) => p.email === e && p.status !== "Ditolak")
  );
}

/**
 * Langkah 5: validasi kelengkapan. Kolom wajib: nama toko, kontak, email, password,
 * dan bot token Telegram ATAU nomor WhatsApp.
 * Kontak (dan nomor WhatsApp bila diisi) harus 8–15 digit, boleh diawali "+".
 * Password minimal 8 karakter. Aturan ini tidak dipakai saat login.
 */
export function validasiPendaftaran(input: InputPendaftaran): Record<string, string> {
  const kolom: Record<string, string> = {};
  if (!isi(input.namaToko)) kolom.namaToko = "Nama toko wajib diisi.";
  const kontak = isi(input.kontak);
  if (!kontak) kolom.kontak = "Kontak wajib diisi.";
  else if (!POLA_NOMOR.test(kontak)) kolom.kontak = "Kontak hanya boleh angka (8-15 digit) dan boleh diawali +.";
  if (!isi(input.email)) kolom.email = "Email wajib diisi.";
  else if (!POLA_EMAIL.test(isi(input.email))) kolom.email = "Format email belum benar.";
  if (!input.password) kolom.password = "Password wajib diisi.";
  else if (input.password.length < 8) kolom.password = "Password minimal 8 karakter.";
  const token = isi(input.botTokenTelegram);
  const wa = isi(input.nomorWhatsApp);
  if (!token && !wa) {
    const p = "Isi bot token Telegram atau nomor WhatsApp.";
    kolom.botTokenTelegram = p;
    kolom.nomorWhatsApp = p;
  } else if (wa && !POLA_NOMOR.test(wa)) {
    kolom.nomorWhatsApp = "Nomor WhatsApp hanya boleh angka (8-15 digit) dan boleh diawali +.";
  }
  return kolom;
}

/** Langkah 5–6, alternatif 5a (data tidak masuk ke D1). */
export async function daftarPelanggan(st: Penyimpanan, input: InputPendaftaran): Promise<Hasil<Pendaftaran>> {
  const kolom = validasiPendaftaran(input);
  if (!kolom.email && emailTerpakai(st, input.email)) kolom.email = "Email ini sudah dipakai pendaftaran lain.";
  if (Object.keys(kolom).length > 0) return { ok: false, pesan: PESAN_DAFTAR_GAGAL, kolom };

  const garam = buatGaram();
  const hash = await hashPassword(input.password, garam);
  const d1 = bacaD1(st);
  const waktu = sekarang();
  const baru: Pendaftaran = {
    id: idBerikut("REG", d1),
    namaToko: isi(input.namaToko),
    kontak: isi(input.kontak),
    email: rapiEmail(input.email),
    hashPassword: hash,
    garam,
    botTokenTelegram: isi(input.botTokenTelegram),
    nomorWhatsApp: isi(input.nomorWhatsApp),
    status: "Menunggu Verifikasi",
    dibuatPada: waktu,
    diperbaruiPada: waktu,
  };
  st.tulis(KUNCI.D1, [...d1, baru]);
  return { ok: true, data: baru, pesan: PESAN_DAFTAR_BERHASIL };
}

// ---------- UC-02 Verifikasi Pendaftaran ----------
/** Langkah 2: daftar pendaftaran baru dari D1. */
export const daftarPendaftaranBaru = (st: Penyimpanan) => pendaftaranMenunggu(bacaD1(st));

function ambilPendaftaranMenunggu(st: Penyimpanan, id: string) {
  const d1 = bacaD1(st);
  const idx = d1.findIndex((p) => p.id === id);
  if (idx < 0 || d1[idx].status !== "Menunggu Verifikasi") return null;
  return { d1, idx };
}

/** Langkah 4–5: D1 jadi "Terverifikasi", salin ke D2 (termasuk data login), kirim info verifikasi berhasil. */
export function setujuiPendaftaran(st: Penyimpanan, id: string): Hasil<Pelanggan> {
  const ada = ambilPendaftaranMenunggu(st, id);
  if (!ada) return { ok: false, pesan: "Data pendaftaran tidak ditemukan atau sudah diverifikasi." };
  const { d1, idx } = ada;
  const waktu = sekarang();
  const p = { ...d1[idx], status: "Terverifikasi" as const, diperbaruiPada: waktu };
  d1[idx] = p;

  const d2 = bacaD2(st);
  const pelanggan: Pelanggan = {
    id: idBerikut("PLG", d2),
    idPendaftaran: p.id,
    namaToko: p.namaToko,
    kontak: p.kontak,
    email: p.email,
    hashPassword: p.hashPassword,
    garam: p.garam,
    botTokenTelegram: p.botTokenTelegram,
    nomorWhatsApp: p.nomorWhatsApp,
    aktifSejak: waktu,
  };
  st.tulis(KUNCI.D1, d1);
  st.tulis(KUNCI.D2, [...d2, pelanggan]);
  kirimNotifikasi(st, p.id, p.kontak, p.namaToko, "Verifikasi pendaftaran berhasil",
    "Pendaftaran Anda telah terverifikasi. Akun pelanggan Anda sudah aktif dan bisa dipakai masuk dengan email dan password yang didaftarkan.");
  return { ok: true, data: pelanggan, pesan: "Pendaftaran terverifikasi dan pelanggan aktif tersimpan di D2." };
}

/** Alternatif 4a: D1 jadi "Ditolak" + alasan, tidak masuk D2, kirim info ditolak + alasan. */
export function tolakPendaftaran(st: Penyimpanan, id: string, alasan: string): Hasil<Pendaftaran> {
  if (!isi(alasan)) return { ok: false, pesan: "Alasan penolakan wajib diisi.", kolom: { alasan: "Wajib diisi." } };
  const ada = ambilPendaftaranMenunggu(st, id);
  if (!ada) return { ok: false, pesan: "Data pendaftaran tidak ditemukan atau sudah diverifikasi." };
  const { d1, idx } = ada;
  const p = { ...d1[idx], status: "Ditolak" as const, alasanPenolakan: isi(alasan), diperbaruiPada: sekarang() };
  d1[idx] = p;
  st.tulis(KUNCI.D1, d1);
  kirimNotifikasi(st, p.id, p.kontak, p.namaToko, "Pendaftaran ditolak",
    `Pendaftaran Anda ditolak. Alasan: ${p.alasanPenolakan}. Silakan perbaiki data dan ajukan ulang.`);
  return { ok: true, data: p, pesan: "Pendaftaran ditolak. Info penolakan beserta alasan dikirim ke pelanggan." };
}

// ---------- UC-04 Kirim Laporan Kendala ----------
export interface InputLaporan {
  kategori: string;
  deskripsi: string;
  bukti?: string;
  /** Isi file bukti (data URL). Diisi bila pelanggan melampirkan gambar atau PDF kecil. */
  buktiData?: string;
}

export const KATEGORI_KENDALA = ["Payment gateway", "Produk terkirim ganda", "Lainnya"];
export const PESAN_LAPORAN_GAGAL = "Info laporan belum lengkap";
export const PESAN_PENYIMPANAN_PENUH =
  "Laporan gagal dikirim karena penyimpanan browser penuh. Coba lampirkan gambar yang lebih kecil, atau kirim tanpa bukti.";

/** Langkah 5: validasi. Kolom wajib: kategori dan deskripsi kronologi. Bukti pendukung opsional. */
export function validasiLaporan(input: InputLaporan): Record<string, string> {
  const kolom: Record<string, string> = {};
  if (!KATEGORI_KENDALA.includes(input.kategori)) kolom.kategori = "Pilih kategori masalah.";
  if (!isi(input.deskripsi)) kolom.deskripsi = "Deskripsi kronologi wajib diisi.";
  return kolom;
}

/** Langkah 5–6, alternatif 5a (tidak disimpan ke D3). */
export function kirimLaporan(st: Penyimpanan, idPelanggan: string, input: InputLaporan): Hasil<LaporanKendala> {
  const pelanggan = bacaD2(st).find((p) => p.id === idPelanggan);
  if (!pelanggan) return { ok: false, pesan: "Akun pelanggan tidak ditemukan." };

  const kolom = validasiLaporan(input);
  if (Object.keys(kolom).length > 0) return { ok: false, pesan: PESAN_LAPORAN_GAGAL, kolom };

  const d3 = bacaD3(st);
  const waktu = sekarang();
  const laporan: LaporanKendala = {
    nomorTiket: idBerikut("TKT", d3),
    idPelanggan,
    namaToko: pelanggan.namaToko,
    kategori: input.kategori,
    deskripsi: isi(input.deskripsi),
    bukti: isi(input.bukti) || undefined,
    buktiData: input.buktiData || undefined,
    status: "Menunggu",
    dibuatPada: waktu,
    diperbaruiPada: waktu,
  };
  try {
    st.tulis(KUNCI.D3, [...d3, laporan]);
  } catch {
    // Penyimpanan browser penuh (biasanya karena gambar bukti): laporan tidak disimpan.
    return { ok: false, pesan: PESAN_PENYIMPANAN_PENUH };
  }
  return { ok: true, data: laporan, pesan: `Laporan berhasil dikirim. Nomor tiket: ${laporan.nomorTiket}` };
}

// ---------- UC-05 Lihat Dashboard Kendala ----------
export const PESAN_DASHBOARD_KOSONG = "Belum ada laporan kendala";

/** Langkah 2: ambil semua tiket dari D3 (terbaru di atas). Kosong = alternatif 2a. */
export const daftarLaporan = (st: Penyimpanan) => laporanTerbaru(bacaD3(st));

/** Langkah 4: detail satu tiket. */
export const detailLaporan = (st: Penyimpanan, nomorTiket: string) =>
  bacaD3(st).find((l) => l.nomorTiket === nomorTiket) ?? null;

// ---------- UC-06 Perbarui Status Laporan ----------
export const PESAN_STATUS_GAGAL =
  "Pembaruan status gagal disimpan. Silakan coba simpan ulang.";

/** Langkah 5, alternatif 5a. Jika gagal simpan, D3 tidak berubah. */
export function perbaruiStatus(
  st: Penyimpanan,
  nomorTiket: string,
  status: StatusLaporan,
  catatan: string,
  opsi: { gangguanKoneksi?: boolean } = {},
): Hasil<LaporanKendala> {
  if (!SEMUA_STATUS_LAPORAN.includes(status)) return { ok: false, pesan: "Status tidak valid." };
  const d3 = bacaD3(st);
  const idx = d3.findIndex((l) => l.nomorTiket === nomorTiket);
  if (idx < 0) return { ok: false, pesan: "Tiket laporan tidak ditemukan." };

  const diperbarui: LaporanKendala = {
    ...d3[idx],
    status,
    catatan: isi(catatan) || undefined,
    diperbaruiPada: sekarang(),
  };
  const salinan = [...d3];
  salinan[idx] = diperbarui;

  const target = opsi.gangguanKoneksi ? penyimpananTerganggu(st) : st;
  try {
    target.tulis(KUNCI.D3, salinan);
  } catch {
    return { ok: false, pesan: PESAN_STATUS_GAGAL };
  }
  return { ok: true, data: diperbarui, pesan: `Status tiket ${nomorTiket} berhasil diperbarui menjadi "${status}".` };
}

// ---------- UC-07 Lihat Status Laporan ----------
/** Langkah 2: hanya laporan milik pelanggan ini dari D3 (terbaru di atas). Kosong = alternatif 2a ("Belum ada laporan kendala"). */
export const daftarLaporanPelanggan = (st: Penyimpanan, idPelanggan: string) =>
  laporanPelanggan(bacaD3(st), idPelanggan);

// ---------- UC-08 Login Pelanggan dan UC-09 Login Owner/Admin ----------
export const PESAN_LOGIN_GAGAL = "Email atau password salah";

async function periksaLogin<T extends { email: string; hashPassword?: string; garam?: string }>(
  daftar: T[],
  email: string,
  password: string,
): Promise<T | null> {
  const akun = daftar.find((a) => a.email === rapiEmail(email));
  if (!akun || !password || !akun.hashPassword || !akun.garam) return null;
  return (await cocokPassword(password, akun.garam, akun.hashPassword)) ? akun : null;
}

/** UC-08 langkah 5: periksa data login ke D2 Data Pelanggan. Gagal = alternatif 5a. */
export async function loginPelanggan(st: Penyimpanan, email: string, password: string): Promise<Hasil<Pelanggan>> {
  const akun = await periksaLogin(bacaD2(st), email, password);
  if (!akun) return { ok: false, pesan: PESAN_LOGIN_GAGAL };
  return { ok: true, data: akun, pesan: "" };
}

/** UC-09 langkah 5: periksa data login ke D4 Data Admin. Gagal = alternatif 5a. */
export async function loginAdmin(st: Penyimpanan, email: string, password: string): Promise<Hasil<Admin>> {
  const akun = await periksaLogin(bacaD4(st), email, password);
  if (!akun) return { ok: false, pesan: PESAN_LOGIN_GAGAL };
  return { ok: true, data: akun, pesan: "" };
}

/** Akun Owner/Admin dibuat langsung di sistem (bukan lewat UC-01) dan disimpan di D4. */
export async function buatAkunAdmin(st: Penyimpanan, nama: string, email: string, password: string): Promise<Admin> {
  const d4 = bacaD4(st);
  const garam = buatGaram();
  const admin: Admin = {
    id: idBerikut("ADM", d4),
    nama: isi(nama),
    email: rapiEmail(email),
    hashPassword: await hashPassword(password, garam),
    garam,
    dibuatPada: sekarang(),
  };
  st.tulis(KUNCI.D4, [...d4, admin]);
  return admin;
}
