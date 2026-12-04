// Ikon garis 2px, ujung bulat, kisi 24x24 (gaya ikon FUSIONIFY UI). Digambar sendiri, sederhana.

const JALUR: Record<string, string> = {
  beranda: "M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10",
  panduan: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M8 7h7M8 11h7",
  laporan: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  riwayat: "M12 7v5l3 2M3 12a9 9 0 109-9 9 9 0 00-7 3.3M3 4v4h4",
  notifikasi: "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4",
  verifikasi: "M9 12l2 2 4-4M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z",
  dasbor: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  keluar: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11",
  menu: "M4 7h16M4 12h16M4 17h16",
  bulan: "M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z",
  matahari: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  kembali: "M15 6l-6 6 6 6",
};

export function Ikon({ nama, className }: { nama: keyof typeof JALUR | string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={JALUR[nama] ?? ""} />
    </svg>
  );
}
