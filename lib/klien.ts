// Panggilan ke RPC Supabase. Browser tidak membaca tabel langsung.
// Pesan gagal disamakan dengan alur use case yang sudah ada.

import { rpc } from "./supabase";
import {
  InputLaporan,
  InputPendaftaran,
  PESAN_DAFTAR_GAGAL,
  PESAN_LAPORAN_GAGAL,
  PESAN_LOGIN_GAGAL,
  PESAN_PENYIMPANAN_PENUH,
  PESAN_STATUS_GAGAL,
  validasiLaporan,
  validasiPendaftaran,
} from "./sistem";
import {
  Admin,
  Hasil,
  LaporanKendala,
  NotifikasiSimulasi,
  Pelanggan,
  Pendaftaran,
  StatusLaporan,
  SEMUA_STATUS_LAPORAN,
} from "./types";

export const PESAN_GANGGUAN = "Gagal terhubung ke server. Periksa koneksi lalu coba lagi.";

const RAHASIA = new Set(["hashPassword", "garam", "hash_password"]);
const BATAS_BUKTI = 2_000_000;

export type Balasan<T> = Hasil<T> & { token?: string; kode?: string };

export interface Cuplikan {
  peran: "admin" | "pelanggan";
  admin: Admin | null;
  pelangganAktif: Pelanggan | null;
  pendaftaran: Pendaftaran[];
  pelanggan: Pelanggan[];
  laporan: LaporanKendala[];
  notifikasi: NotifikasiSimulasi[];
}

export type HasilCuplikan =
  | { ok: true; cuplikan: Cuplikan }
  | { ok: false; pesan: string; kode?: string };

function aman<T>(nilai: T): T {
  if (Array.isArray(nilai)) return nilai.map((item) => aman(item)) as T;
  if (!nilai || typeof nilai !== "object") return nilai;
  const hasil: Record<string, unknown> = {};
  for (const [kunci, isi] of Object.entries(nilai as Record<string, unknown>)) {
    if (isi === null || isi === undefined || RAHASIA.has(kunci)) continue;
    hasil[kunci] = aman(isi);
  }
  return hasil as T;
}

function bacaKolom(nilai: unknown): Record<string, string> | undefined {
  if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) return undefined;
  const kolom: Record<string, string> = {};
  for (const [kunci, isi] of Object.entries(nilai)) {
    if (typeof isi === "string" && isi) kolom[kunci] = isi;
  }
  return Object.keys(kolom).length > 0 ? kolom : undefined;
}

function bacaHasil<T>(mentah: unknown, pesanJaringan: string): Balasan<T> {
  if (!mentah || typeof mentah !== "object") return { ok: false, pesan: pesanJaringan };
  const baris = mentah as Record<string, unknown>;
  const pesan = typeof baris.pesan === "string" ? baris.pesan : pesanJaringan;
  const kode = typeof baris.kode === "string" ? baris.kode : undefined;
  if (baris.ok !== true) return { ok: false, pesan, kolom: bacaKolom(baris.kolom), kode };
  const data = baris.data === undefined || baris.data === null ? undefined : aman(baris.data as T);
  const token = typeof baris.token === "string" ? baris.token : undefined;
  return { ok: true, pesan, data: data as T, token };
}

async function panggil<T>(
  nama: string,
  args: Record<string, unknown>,
  pesanJaringan: string,
  wajibData = true,
): Promise<Balasan<T>> {
  try {
    const { data, error } = await rpc(nama, args);
    if (error) return { ok: false, pesan: pesanJaringan };
    const hasil = bacaHasil<T>(data, pesanJaringan);
    if (hasil.ok && wajibData && (hasil.data === undefined || hasil.data === null)) {
      return { ok: false, pesan: pesanJaringan };
    }
    return hasil;
  } catch {
    return { ok: false, pesan: pesanJaringan };
  }
}

function daftarObjek<T>(nilai: unknown): T[] {
  if (!Array.isArray(nilai)) return [];
  return nilai.filter((item) => item && typeof item === "object").map((item) => aman(item) as T);
}

export function bacaCuplikan(mentah: unknown): HasilCuplikan {
  if (!mentah || typeof mentah !== "object") return { ok: false, pesan: PESAN_GANGGUAN };
  const baris = mentah as Record<string, unknown>;
  if (baris.ok !== true) {
    return {
      ok: false,
      pesan: typeof baris.pesan === "string" ? baris.pesan : PESAN_GANGGUAN,
      kode: typeof baris.kode === "string" ? baris.kode : undefined,
    };
  }
  const peran = baris.peran;
  if (peran !== "admin" && peran !== "pelanggan") return { ok: false, pesan: PESAN_GANGGUAN };
  const admin = baris.admin && typeof baris.admin === "object" ? aman(baris.admin as Admin) : null;
  const pelangganAktif =
    baris.pelangganAktif && typeof baris.pelangganAktif === "object"
      ? aman(baris.pelangganAktif as Pelanggan)
      : null;
  if (peran === "admin" && !admin) return { ok: false, pesan: PESAN_GANGGUAN };
  if (peran === "pelanggan" && !pelangganAktif) return { ok: false, pesan: PESAN_GANGGUAN };
  switch (peran) {
    case "admin":
    case "pelanggan":
      return {
        ok: true,
        cuplikan: {
          peran,
          admin: peran === "admin" ? admin : null,
          pelangganAktif: peran === "pelanggan" ? pelangganAktif : null,
          pendaftaran: daftarObjek<Pendaftaran>(baris.pendaftaran),
          pelanggan: daftarObjek<Pelanggan>(baris.pelanggan),
          laporan: daftarObjek<LaporanKendala>(baris.laporan),
          notifikasi: daftarObjek<NotifikasiSimulasi>(baris.notifikasi),
        },
      };
    default: {
      const tidakDikenal: never = peran;
      return tidakDikenal;
    }
  }
}

export async function muatDariServer(token: string): Promise<HasilCuplikan> {
  if (!token) return { ok: false, pesan: "Sesi tidak berlaku.", kode: "sesi" };
  try {
    const { data, error } = await rpc("apsi_muat", { p_token: token });
    if (error) return { ok: false, pesan: PESAN_GANGGUAN };
    return bacaCuplikan(data);
  } catch {
    return { ok: false, pesan: PESAN_GANGGUAN };
  }
}

export async function daftarPelanggan(input: InputPendaftaran): Promise<Balasan<Pendaftaran>> {
  const kolom = validasiPendaftaran(input);
  if (Object.keys(kolom).length > 0) return { ok: false, pesan: PESAN_DAFTAR_GAGAL, kolom };
  return panggil<Pendaftaran>("apsi_daftar", {
    p_nama_toko: input.namaToko,
    p_kontak: input.kontak,
    p_email: input.email,
    p_password: input.password,
    p_bot_token: input.botTokenTelegram,
    p_nomor_wa: input.nomorWhatsApp,
  }, PESAN_GANGGUAN);
}

async function masuk(nama: string, email: string, password: string): Promise<Balasan<Pelanggan | Admin>> {
  if (!email.trim() || !password) return { ok: false, pesan: PESAN_LOGIN_GAGAL };
  const hasil = await panggil<Pelanggan | Admin>(nama, { p_email: email, p_password: password }, PESAN_GANGGUAN);
  if (hasil.ok && !hasil.token) return { ok: false, pesan: PESAN_GANGGUAN };
  return hasil;
}

export function loginPelanggan(email: string, password: string) {
  return masuk("apsi_login_pelanggan", email, password) as Promise<Balasan<Pelanggan>>;
}

export function loginAdmin(email: string, password: string) {
  return masuk("apsi_login_admin", email, password) as Promise<Balasan<Admin>>;
}

export function keluar(token: string) {
  if (!token) return Promise.resolve({ ok: true as const, data: null, pesan: "" });
  return panggil<null>("apsi_keluar", { p_token: token }, PESAN_GANGGUAN, false);
}

export async function setujuiPendaftaran(token: string, id: string) {
  return panggil<Pelanggan>("apsi_setujui", { p_token: token, p_id: id }, PESAN_GANGGUAN);
}

export async function tolakPendaftaran(token: string, id: string, alasan: string) {
  return panggil<Pendaftaran>("apsi_tolak", { p_token: token, p_id: id, p_alasan: alasan }, PESAN_GANGGUAN);
}

export async function kirimLaporan(token: string, input: InputLaporan): Promise<Balasan<LaporanKendala>> {
  const kolom = validasiLaporan(input);
  if (Object.keys(kolom).length > 0) return { ok: false, pesan: PESAN_LAPORAN_GAGAL, kolom };
  if ((input.buktiData?.length ?? 0) > BATAS_BUKTI) return { ok: false, pesan: PESAN_PENYIMPANAN_PENUH };
  return panggil<LaporanKendala>("apsi_kirim_laporan", {
    p_token: token,
    p_kategori: input.kategori,
    p_deskripsi: input.deskripsi,
    p_bukti: input.bukti ?? "",
    p_bukti_data: input.buktiData ?? "",
  }, PESAN_GANGGUAN);
}

export async function perbaruiStatus(
  token: string,
  nomorTiket: string,
  status: StatusLaporan,
  catatan: string,
  opsi: { gangguanKoneksi?: boolean } = {},
): Promise<Balasan<LaporanKendala>> {
  if (!SEMUA_STATUS_LAPORAN.includes(status)) return { ok: false, pesan: "Status tidak valid." };
  if (opsi.gangguanKoneksi) return { ok: false, pesan: PESAN_STATUS_GAGAL };
  return panggil<LaporanKendala>("apsi_perbarui_status", {
    p_token: token,
    p_nomor_tiket: nomorTiket,
    p_status: status,
    p_catatan: catatan,
  }, PESAN_STATUS_GAGAL);
}

export function kosongkanSemua(token: string) {
  return panggil<null>("apsi_kosongkan", { p_token: token }, PESAN_GANGGUAN, false);
}
