// Hanya token sesi dan saklar uji gangguan yang tinggal di browser.
// Data pendaftaran, pelanggan, laporan, dan notifikasi ada di Supabase.

const KUNCI_TOKEN = "apsi_token";
const KUNCI_GANGGUAN = "apsi_gangguan_koneksi";

function simpan(kunci: string, nilai: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (nilai === null) window.localStorage.removeItem(kunci);
    else window.localStorage.setItem(kunci, nilai);
  } catch {
    /* browser menolak penyimpanan: sesi hanya bertahan di memori tab ini */
  }
};

export function bacaToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const nilai = window.localStorage.getItem(KUNCI_TOKEN);
    return nilai && nilai.length > 0 ? nilai : null;
  } catch {
    return null;
  }
}

export function simpanToken(token: string | null) {
  simpan(KUNCI_TOKEN, token);
}

export function bacaGangguanLokal(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KUNCI_GANGGUAN) === "1";
  } catch {
    return false;
  }
}

export function simpanGangguanLokal(nyala: boolean) {
  simpan(KUNCI_GANGGUAN, nyala ? "1" : null);
}
