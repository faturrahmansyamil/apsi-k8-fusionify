import wordmark from "@/aset/wordmark.svg";
import wordmarkPutih from "@/aset/wordmark-white.svg";
import wordmarkMonoPutih from "@/aset/wordmark-mono-white.svg";

// Wordmark resmi dari FUSIONIFY UI (brand/). Jangan diganti dengan teks berhuruf.
// varian "otomatis": biru di tema terang, putih di tema gelap. "putih": untuk latar biru.
export function Logo({ varian = "otomatis", lebar = 150 }: { varian?: "otomatis" | "putih"; lebar?: number }) {
  const tinggi = Math.round((lebar * 139) / 800);
  if (varian === "putih") {
    return <img src={wordmarkMonoPutih.src} width={lebar} height={tinggi} alt="FUSIONIFY" />;
  }
  return (
    <>
      <img className="hanya-terang" src={wordmark.src} width={lebar} height={tinggi} alt="FUSIONIFY" />
      <img className="hanya-gelap" src={wordmarkPutih.src} width={lebar} height={tinggi} alt="FUSIONIFY" />
    </>
  );
}
