"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSistem } from "@/lib/useSistem";
import { loginAdmin } from "@/lib/sistem";
import { HalamanMasuk } from "@/components/HalamanMasuk";

// UC-09 Login Owner/Admin. Data login diperiksa ke D4 Data Admin.
// Halaman ini tidak ditautkan dari halaman pelanggan mana pun; dibuka lewat alamat /admin/masuk.
export default function MasukAdmin() {
  const { siap, st, adminAktif, setSesi } = useSistem();
  const router = useRouter();

  useEffect(() => {
    if (siap && adminAktif) router.replace("/admin");
  }, [siap, adminAktif, router]);

  return (
    <HalamanMasuk
      uc="UC-09 Login Owner/Admin"
      judul="Masuk Owner/Admin"
      sub="Khusus pengelola PT Fusionify Digital Store. Akun dibuat langsung di sistem."
      panelJudul="Panel pengelolaan"
      panelIsi="Verifikasi pendaftaran pelanggan dan tangani laporan kendala dari satu tempat."
      onMasuk={async (email, password) => {
        const h = await loginAdmin(st, email, password);
        if (h.ok) {
          setSesi({ peran: "admin", idAdmin: h.data.id });
          router.push("/admin"); // langkah 6: beranda Owner/Admin
        }
        return h;
      }}
    />
  );
}
