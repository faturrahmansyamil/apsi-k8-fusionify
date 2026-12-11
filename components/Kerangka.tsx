"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { laporanPelanggan, pendaftaranMenunggu } from "@/lib/sistem";
import { Ikon } from "./Ikon";
import { Logo } from "./Logo";
import { TombolTema } from "./TombolTema";

type Peran = "pelanggan" | "admin";

// Menu tiap aktor terpisah (revisi asdos: halaman pelanggan dan Owner/Admin tidak boleh menyatu).
const MENU: Record<Peran, { href: string; label: string; ikon: string }[]> = {
  pelanggan: [
    { href: "/pelanggan", label: "Beranda", ikon: "beranda" },
    { href: "/pelanggan/panduan", label: "Pusat Panduan", ikon: "panduan" },
    { href: "/pelanggan/laporan", label: "Laporan Kendala", ikon: "laporan" },
    { href: "/pelanggan/riwayat", label: "Riwayat Laporan", ikon: "riwayat" },
    { href: "/pelanggan/notifikasi", label: "Notifikasi", ikon: "notifikasi" },
  ],
  admin: [
    { href: "/admin", label: "Beranda", ikon: "beranda" },
    { href: "/admin/verifikasi", label: "Verifikasi Pendaftaran", ikon: "verifikasi" },
    { href: "/admin/dashboard", label: "Dashboard Kendala", ikon: "dasbor" },
    { href: "/admin/notifikasi", label: "Log Notifikasi", ikon: "notifikasi" },
  ],
};

const tanpaGaris = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

/** Memilih kerangka sesuai alamat: halaman masuk, aplikasi pelanggan, aplikasi admin, atau halaman publik. */
export function Kerangka({ children }: { children: ReactNode }) {
  const path = tanpaGaris(usePathname());
  if (path === "/masuk" || path === "/admin/masuk") return <>{children}</>;
  if (path.startsWith("/pelanggan")) return <KerangkaAplikasi peran="pelanggan" path={path}>{children}</KerangkaAplikasi>;
  if (path.startsWith("/admin")) return <KerangkaAplikasi peran="admin" path={path}>{children}</KerangkaAplikasi>;
  return <KerangkaPublik>{children}</KerangkaPublik>;
}

/** Halaman publik untuk tamu/pelanggan. Tidak ada tautan ke halaman Owner/Admin di sini. */
function KerangkaPublik({ children }: { children: ReactNode }) {
  const { siap, pelangganAktif } = useSistem();
  return (
    <div className="publik">
      <nav className="nav-publik" aria-label="Menu utama">
        <div className="isi">
          <Link href="/" className="merek" aria-label="Beranda"><Logo lebar={140} /></Link>
          <span className="spacer" />
          <TombolTema />
          {siap && pelangganAktif ? (
            <Link className="btn sm" href="/pelanggan">Beranda pelanggan</Link>
          ) : (
            <>
              <Link className="btn ghost sm" href="/daftar">Daftar</Link>
              <Link className="btn sm" href="/masuk">Masuk</Link>
            </>
          )}
        </div>
      </nav>
      <main className="isi-publik">{children}</main>
      <footer className="kaki-publik">
        <div className="isi">
          <span>PT Fusionify Digital Store</span>
        </div>
      </footer>
    </div>
  );
}

function KerangkaAplikasi({ peran, path, children }: { peran: Peran; path: string; children: ReactNode }) {
  const { siap, galatMuat, data, pelangganAktif, adminAktif, keluar, segarkan } = useSistem();
  const router = useRouter();
  const [laciBuka, setLaciBuka] = useState(false);
  useEffect(() => setLaciBuka(false), [path]);

  if (!siap) return <p className="kecil" style={{ padding: 24 }}>Memuat…</p>;

  const masuk = peran === "admin" ? !!adminAktif : !!pelangganAktif;
  if (!masuk && galatMuat) {
    return (
      <div className="publik">
        <main className="isi-publik form-sempit">
          <div className="note gagal" role="alert">{galatMuat}</div>
          <div><button type="button" className="btn" onClick={() => void segarkan()}>Coba lagi</button></div>
        </main>
      </div>
    );
  }
  if (!masuk) {
    // Halaman aktor hanya bisa dibuka setelah login (UC-08 / UC-09).
    return (
      <div className="publik">
        <main className="isi-publik form-sempit">
          <div className="note warn">
            Halaman ini hanya untuk {peran === "admin" ? "Owner/Admin" : "Pelanggan UMKM yang sudah terverifikasi"}. Silakan masuk dulu.
          </div>
          <div>
            <Link className="btn" href={peran === "admin" ? "/admin/masuk" : "/masuk"}>Ke halaman masuk</Link>
          </div>
        </main>
      </div>
    );
  }

  const hitung: Record<string, number> =
    peran === "admin"
      ? {
          "/admin/verifikasi": pendaftaranMenunggu(data.pendaftaran).length,
          "/admin/dashboard": data.laporan.filter((l) => l.status === "Menunggu").length,
        }
      : { "/pelanggan/riwayat": pelangganAktif ? laporanPelanggan(data.laporan, pelangganAktif.id).filter((l) => l.status !== "Selesai").length : 0 };

  const nama = peran === "admin" ? adminAktif?.nama : pelangganAktif?.namaToko;
  const email = peran === "admin" ? adminAktif?.email : pelangganAktif?.email;

  function keluarAkun() {
    void keluar();
    router.push(peran === "admin" ? "/admin/masuk" : "/");
  }

  return (
    <div className={`app ${laciBuka ? "side-terbuka" : ""}`} data-kepadatan="padat">
      <aside className="side" id="sidebar" aria-label={peran === "admin" ? "Menu Owner/Admin" : "Menu pelanggan"}>
        <Link href={MENU[peran][0].href} className="side-merek">
          <Logo lebar={150} />
          <small>{peran === "admin" ? "Panel Owner/Admin" : "Layanan Pelanggan"}</small>
        </Link>
        <nav className="side-nav">
          <span className="grup">Menu</span>
          {MENU[peran].map((m) => (
            <Link key={m.href} href={m.href} aria-current={path === m.href ? "page" : undefined}>
              <Ikon nama={m.ikon} />
              {m.label}
              {!!hitung[m.href] && <span className="hitung">{hitung[m.href]}</span>}
            </Link>
          ))}
        </nav>
        <div className="side-kaki">
          <div className="pengguna">
            <b>{nama}</b>
            <small>{email}</small>
          </div>
          <button type="button" className="btn ghost sm blok" onClick={keluarAkun}>
            <Ikon nama="keluar" /> Keluar
          </button>
        </div>
      </aside>
      <div className="tirai" onClick={() => setLaciBuka(false)} aria-hidden="true" />
      <div className="app-main">
        <div className="topbar">
          <button type="button" className="ikon-btn side-buka" aria-label="Buka menu" aria-controls="sidebar" aria-expanded={laciBuka} onClick={() => setLaciBuka(true)}>
            <Ikon nama="menu" />
          </button>
          <span className="peran">{peran === "admin" ? "Owner/Admin" : "Pelanggan UMKM"}</span>
          <span className="spacer" />
          <TombolTema />
        </div>
        <main className="app-body">
          {galatMuat && <div className="note gagal" role="alert" style={{ marginBottom: 16 }}>{galatMuat}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
