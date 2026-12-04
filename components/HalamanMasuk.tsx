"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useRef, useState } from "react";
import { Hasil } from "@/lib/types";
import { Kolom } from "./UI";
import { Logo } from "./Logo";
import { TombolTema } from "./TombolTema";

/**
 * Halaman masuk bergaya FUSIONIFY UI: panel biru dengan segel di kiri, form di kanan (tanpa maskot).
 * Dipakai UC-08 (pelanggan) dan UC-09 (Owner/Admin) dengan isi dan penyimpanan masing-masing.
 */
export function HalamanMasuk({
  uc, judul, sub, panelJudul, panelIsi, tautanKiri, onMasuk, atasKiri,
}: {
  uc: string;
  judul: string;
  sub: string;
  panelJudul: string;
  panelIsi: string;
  /** Tautan sekunder di kiri bawah form (boleh kosong). */
  tautanKiri?: ReactNode;
  /** Tautan kecil di atas form (mis. kembali ke beranda). */
  atasKiri?: ReactNode;
  onMasuk: (email: string, password: string) => Promise<Hasil<unknown>>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gagal, setGagal] = useState("");
  const [proses, setProses] = useState(false);

  const sedangKirim = useRef(false);

  async function kirim(e: FormEvent) {
    e.preventDefault(); // langkah 4: tekan tombol masuk
    if (sedangKirim.current) return;
    sedangKirim.current = true;
    setProses(true);
    const h = await onMasuk(email, password); // langkah 5
    sedangKirim.current = false;
    setProses(false);
    if (!h.ok) {
      setGagal(h.pesan); // alur 5a: isi ulang data login
      setPassword("");
    }
  }

  return (
    <div className="auth">
      <aside className="auth-art">
        <span className="segel" aria-hidden="true" />
        <span className="segel kecil" aria-hidden="true" />
        <span className="merek"><Logo varian="putih" lebar={170} /></span>
        <div className="copy">
          <span className="kicker">{uc}</span>
          <h2>{panelJudul}<span className="titik" style={{ color: "var(--on-dark-2)" }}>.</span></h2>
          <p>{panelIsi}</p>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-atas">
            {atasKiri ?? <span />}
            <TombolTema />
          </div>
          <div>
            <h1>{judul}<span className="titik">.</span></h1>
            <p className="sub" style={{ marginTop: 10 }}>{sub}</p>
          </div>
          {gagal && <div className="note gagal" role="alert">{gagal}</div>}
          <form className="form" onSubmit={kirim} noValidate>
            <Kolom id="email" label="Email">
              <input id="email" className="input" type="email" autoComplete="username" value={email}
                aria-invalid={!!gagal} onChange={(e) => setEmail(e.target.value)} />
            </Kolom>
            <Kolom id="password" label="Password">
              <input id="password" className="input" type="password" autoComplete="current-password" value={password}
                aria-invalid={!!gagal} onChange={(e) => setPassword(e.target.value)} />
            </Kolom>
            <div className="baris-aksi">
              {tautanKiri ?? <span />}
              <div className="kanan">
                <button type="submit" className="btn" disabled={proses}>{proses ? "Memeriksa…" : "Masuk"}</button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export const TautanBeranda = () => <Link href="/" className="kecil">← Beranda</Link>;
