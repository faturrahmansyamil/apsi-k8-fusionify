// Akun admin contoh untuk tes penyimpanan memori.
// Aplikasi yang berjalan tidak memanggil fungsi ini.
// Akun yang sama (email dan password) di-seed oleh migration SQL sebagai hash bcrypt.

import { KUNCI, Penyimpanan } from "./penyimpanan";
import { bacaD4, buatAkunAdmin } from "./sistem";
import { buatGaram, cocokPassword, hashPassword } from "./sandi";

/**
 * Akun Owner/Admin contoh. Dibuat langsung di sistem, bukan lewat pendaftaran.
 * HANYA untuk demo. Di Supabase akun ini diisi migration; di tes memori diisi siapkanAdminAwal.
 */
export const ADMIN_DEMO = { nama: "Owner Fusionify", email: "admin@fusionify.test", password: "admin123" };

export async function siapkanAdminAwal(st: Penyimpanan) {
  const d4 = bacaD4(st);
  if (d4.length === 0) {
    await buatAkunAdmin(st, ADMIN_DEMO.nama, ADMIN_DEMO.email, ADMIN_DEMO.password);
    return;
  }
  // Penyimpanan yang masih menyimpan hash lama: samakan, data lain tidak disentuh.
  const i = d4.findIndex((a) => a.email === ADMIN_DEMO.email);
  if (i < 0 || !d4[i].garam || !d4[i].hashPassword) return;
  if (await cocokPassword(ADMIN_DEMO.password, d4[i].garam, d4[i].hashPassword)) return;
  const garam = buatGaram();
  const baru = [...d4];
  baru[i] = { ...d4[i], garam, hashPassword: await hashPassword(ADMIN_DEMO.password, garam) };
  st.tulis(KUNCI.D4, baru);
}
