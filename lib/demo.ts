// Sesi login, akun admin awal, dan alat bantu demo.

import { KUNCI, Penyimpanan } from "./penyimpanan";
import { bacaD4, buatAkunAdmin } from "./sistem";

/** Sesi hasil UC-08 (pelanggan) atau UC-09 (Owner/Admin). Disimpan di browser. */
export type Sesi = { peran: "admin"; idAdmin: string } | { peran: "pelanggan"; idPelanggan: string } | null;

export const bacaSesi = (st: Penyimpanan) => st.baca<Sesi>(KUNCI.SESI, null);
export const simpanSesi = (st: Penyimpanan, s: Sesi) =>
  s ? st.tulis(KUNCI.SESI, s) : st.hapus(KUNCI.SESI);

/**
 * Akun Owner/Admin contoh untuk demo, dibuat langsung di sistem (D4) saat D4 masih kosong.
 * HANYA untuk draft/presentasi. Di sistem nyata akun admin dibuat oleh pengelola dengan password sendiri.
 */
export const ADMIN_DEMO = { nama: "Owner Fusionify", email: "admin@fusionify.test", password: "DemoAdmin#2026" };

export async function siapkanAdminAwal(st: Penyimpanan) {
  if (bacaD4(st).length === 0) await buatAkunAdmin(st, ADMIN_DEMO.nama, ADMIN_DEMO.email, ADMIN_DEMO.password);
}

export const bacaGangguan = (st: Penyimpanan) => st.baca<boolean>(KUNCI.GANGGUAN, false);
export const simpanGangguan = (st: Penyimpanan, v: boolean) => st.tulis(KUNCI.GANGGUAN, v);

/** Kosongkan semua data (D1–D4, notifikasi, sesi), lalu buat ulang akun admin contoh. */
export async function kosongkanSemua(st: Penyimpanan) {
  Object.values(KUNCI).forEach((k) => st.hapus(k));
  await siapkanAdminAwal(st);
}
