// Menyiapkan file bukti pendukung (UC-04) agar bisa disimpan bersama laporan di D3.
// Gambar diperkecil dulu supaya muat di penyimpanan browser; PDF hanya diterima bila kecil.

export const SISI_MAKS_GAMBAR = 1280;
export const UKURAN_MAKS_PDF = 1024 * 1024; // 1 MB

export type HasilBukti =
  | { ok: true; nama: string; data: string }
  | { ok: false; pesan: string };

function bacaSebagaiDataUrl(file: Blob): Promise<string> {
  return new Promise((selesai, gagal) => {
    const r = new FileReader();
    r.onload = () => selesai(String(r.result));
    r.onerror = () => gagal(r.error);
    r.readAsDataURL(file);
  });
}

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((selesai, gagal) => {
    const img = new Image();
    img.onload = () => selesai(img);
    img.onerror = () => gagal(new Error("Gambar tidak bisa dibaca"));
    img.src = src;
  });
}

async function perkecilGambar(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await muatGambar(url);
    const skala = Math.min(1, SISI_MAKS_GAMBAR / Math.max(img.naturalWidth, img.naturalHeight));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.max(1, Math.round(img.naturalWidth * skala));
    kanvas.height = Math.max(1, Math.round(img.naturalHeight * skala));
    const ctx = kanvas.getContext("2d");
    if (!ctx) throw new Error("Kanvas tidak tersedia");
    ctx.fillStyle = "#ffffff"; // latar putih untuk PNG transparan
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(img, 0, 0, kanvas.width, kanvas.height);
    return kanvas.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function siapkanBukti(file: File): Promise<HasilBukti> {
  const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (pdf) {
    if (file.size > UKURAN_MAKS_PDF) {
      return { ok: false, pesan: "File PDF terlalu besar (maksimal 1 MB). Kirim tangkapan layar saja." };
    }
    return { ok: true, nama: file.name, data: await bacaSebagaiDataUrl(file) };
  }
  if (!file.type.startsWith("image/")) {
    return { ok: false, pesan: "Bukti harus berupa gambar (JPG/PNG) atau PDF." };
  }
  try {
    return { ok: true, nama: file.name, data: await perkecilGambar(file) };
  } catch {
    return { ok: false, pesan: "Gambar tidak bisa dibaca. Coba simpan ulang sebagai JPG atau PNG." };
  }
}

/** Membuka data URL di tab baru. Browser memblokir data URL langsung, jadi diubah ke blob dulu. */
export function bukaDataUrl(dataUrl: string) {
  const [kepala, isi] = dataUrl.split(",");
  const tipe = kepala.match(/data:([^;]+)/)?.[1] ?? "application/octet-stream";
  const biner = atob(isi);
  const bytes = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) bytes[i] = biner.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: tipe }));
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
