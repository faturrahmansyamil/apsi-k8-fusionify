"use client";

import { bukaDataUrl } from "@/lib/bukti";
import { LaporanKendala } from "@/lib/types";

/** Menampilkan bukti pendukung laporan (UC-05 langkah 4): gambar bisa diperbesar, PDF bisa dibuka. */
export function BuktiLaporan({ laporan }: { laporan: LaporanKendala }) {
  const { bukti, buktiData } = laporan;
  if (!bukti && !buktiData) return <>–</>;
  if (!buktiData) return <>{bukti} <span className="kecil">(file tidak tersimpan)</span></>;

  if (buktiData.startsWith("data:image/")) {
    return (
      <div className="bukti">
        <button type="button" className="bukti-gambar" onClick={() => bukaDataUrl(buktiData)}
          aria-label={`Perbesar bukti ${bukti ?? ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={buktiData} alt={`Bukti ${laporan.nomorTiket}`} />
        </button>
        <span className="kecil">{bukti} · klik gambar untuk memperbesar</span>
      </div>
    );
  }

  return (
    <div className="bukti">
      <button type="button" className="btn ghost sm" onClick={() => bukaDataUrl(buktiData)}>Buka PDF</button>
      <span className="kecil">{bukti}</span>
    </div>
  );
}
