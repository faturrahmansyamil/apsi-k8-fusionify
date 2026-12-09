"use client";

import { useState } from "react";
import { ambilMateri, DAFTAR_MATERI, MateriPanduan } from "@/lib/panduan";
import { JudulHalaman, KepalaPanel } from "@/components/UI";

// UC-03 Akses Panduan Bot
export default function HalamanPanduan() {
  const [materi, setMateri] = useState<MateriPanduan | null>(null);
  const [gagal, setGagal] = useState("");

  function buka(id: string) {
    const h = ambilMateri(id); // langkah 3–4
    if (!h.ok) {
      setGagal(h.pesan); // alur 4a: kembali ke daftar materi
      setMateri(null);
      return;
    }
    setGagal("");
    setMateri(h.data);
  }

  return (
    <>
      <JudulHalaman judul="Pusat Panduan/Tutorial"
        deskripsi="Pelajari cara mengoperasikan bot lewat panduan interaktif dan video tutorial." />

      {materi ? (
        <section className="panel form-sempit">
          <KepalaPanel judul={materi.judul} sub={materi.jenis}
            aksi={<button type="button" className="btn ghost sm" onClick={() => setMateri(null)}>Kembali ke daftar</button>} />
          <p style={{ color: "var(--ink-2)", marginBottom: 12 }}>{materi.ringkasan}</p>
          {materi.langkah && <ol className="langkah">{materi.langkah.map((l) => <li key={l}>{l}</li>)}</ol>}
        </section>
      ) : (
        <>
          {gagal && <div className="note gagal" role="alert">{gagal}</div>}
          <section className="panel">
            <KepalaPanel judul="Daftar materi" sub={`${DAFTAR_MATERI.length} materi`} />
            <ul className="daftar">
              {DAFTAR_MATERI.map((m) => (
                <li key={m.id}>
                  <div className="teks">
                    <span className="jenis">{m.jenis}</span>
                    {!m.tersedia && <span className="chip belum" style={{ marginLeft: 8 }}>Belum tersedia</span>}
                    <div><b>{m.judul}</b></div>
                    <div className="kecil">{m.ringkasan}</div>
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => buka(m.id)}>Buka materi</button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
