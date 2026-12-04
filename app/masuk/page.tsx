"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSistem } from "@/lib/useSistem";
import { loginPelanggan } from "@/lib/sistem";
import { HalamanMasuk, TautanBeranda } from "@/components/HalamanMasuk";

// UC-08 Login Pelanggan. Data login diperiksa ke D2 Data Pelanggan.
export default function MasukPelanggan() {
  const { siap, st, pelangganAktif, setSesi } = useSistem();
  const router = useRouter();

  useEffect(() => {
    if (siap && pelangganAktif) router.replace("/pelanggan");
  }, [siap, pelangganAktif, router]);

  return (
    <HalamanMasuk
      uc="UC-08 Login Pelanggan"
      judul="Masuk pelanggan"
      sub="Pakai email dan password yang Anda isi saat mendaftar. Akun bisa dipakai setelah pendaftaran diverifikasi Owner/Admin."
      panelJudul="Pantau bot toko Anda"
      panelIsi="Baca panduan bot, kirim laporan kendala, dan lihat perkembangan penanganannya."
      atasKiri={<TautanBeranda />}
      tautanKiri={<span className="kecil">Belum punya akun? <Link href="/daftar">Daftar</Link></span>}
      onMasuk={async (email, password) => {
        const h = await loginPelanggan(st, email, password);
        if (h.ok) {
          setSesi({ peran: "pelanggan", idPelanggan: h.data.id });
          router.push("/pelanggan"); // langkah 6: beranda pelanggan
        }
        return h;
      }}
    />
  );
}
