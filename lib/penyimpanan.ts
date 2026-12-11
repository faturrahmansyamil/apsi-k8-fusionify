// Penyimpanan memori untuk tes logika use case.
// Data aplikasi yang berjalan tidak lagi ditulis ke localStorage; lihat lib/klien.ts.

export const KUNCI = {
  D1: "D1_data_pendaftaran",
  D2: "D2_data_pelanggan",
  D3: "D3_data_laporan_kendala",
  D4: "D4_data_admin",
  NOTIFIKASI: "simulasi_notifikasi",
} as const;

export interface Penyimpanan {
  baca<T>(kunci: string, awal: T): T;
  tulis(kunci: string, nilai: unknown): void;
  hapus(kunci: string): void;
}

export function penyimpananMemori(): Penyimpanan {
  const data = new Map<string, string>();
  return {
    baca(kunci, awal) {
      const mentah = data.get(kunci);
      return mentah === undefined ? awal : JSON.parse(mentah);
    },
    tulis(kunci, nilai) {
      data.set(kunci, JSON.stringify(nilai));
    },
    hapus(kunci) {
      data.delete(kunci);
    },
  };
}

/** Dipakai untuk mensimulasikan gangguan koneksi: baca tetap jalan, tulis gagal. */
export function penyimpananTerganggu(asli: Penyimpanan): Penyimpanan {
  return {
    baca: (k, a) => asli.baca(k, a),
    tulis() {
      throw new Error("Gangguan koneksi (simulasi)");
    },
    hapus: (k) => asli.hapus(k),
  };
}
