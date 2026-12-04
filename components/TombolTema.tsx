"use client";

import { Ikon } from "./Ikon";

/** Tombol bulan/matahari. Bawaan mengikuti setelan perangkat; pilihan disimpan di browser. */
export function TombolTema() {
  function ganti() {
    const akar = document.documentElement;
    const gelapSekarang = akar.dataset.theme
      ? akar.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const baru = gelapSekarang ? "light" : "dark";
    akar.dataset.theme = baru;
    try {
      localStorage.setItem("tema", baru);
    } catch {
      /* penyimpanan browser diblokir: mode tetap berganti untuk sesi ini */
    }
  }

  return (
    <button type="button" className="ikon-btn tema" onClick={ganti} aria-label="Ganti mode terang/gelap" title="Ganti mode terang/gelap">
      <Ikon nama="bulan" className="bulan" />
      <Ikon nama="matahari" className="matahari" />
    </button>
  );
}
