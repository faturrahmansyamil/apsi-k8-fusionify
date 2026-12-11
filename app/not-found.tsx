import Link from "next/link";
import { JudulHalaman } from "@/components/UI";

// Halaman 404 statis (out/404.html). Link memakai basePath dan trailingSlash dari next.config.
export default function HalamanTidakDitemukan() {
  return (
    <JudulHalaman
      judul="Halaman tidak ditemukan"
      deskripsi="Alamat yang Anda buka tidak ada di sistem ini. Periksa kembali tautannya, atau kembali ke beranda."
      aksi={<Link className="btn" href="/">Kembali ke beranda</Link>}
    />
  );
}
