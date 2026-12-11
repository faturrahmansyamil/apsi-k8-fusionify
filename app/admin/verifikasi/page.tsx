"use client";

import { useState } from "react";
import { useSistem } from "@/lib/useSistem";
import { pendaftaranMenunggu } from "@/lib/sistem";
import { formatWaktu, JudulHalaman, KepalaPanel, Kolom, Kosong, Lencana } from "@/components/UI";

// UC-02 Verifikasi Pendaftaran
export default function HalamanVerifikasi() {
  const { data, setujuiPendaftaran, tolakPendaftaran } = useSistem();
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [modeTolak, setModeTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [hasil, setHasil] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [proses, setProses] = useState(false);

  const baru = pendaftaranMenunggu(data.pendaftaran); // langkah 2: baca pendaftaran
  const riwayat = data.pendaftaran.filter((p) => p.status !== "Menunggu Verifikasi").reverse();
  const p = baru.find((x) => x.id === dipilih) ?? null;

  function pilih(id: string) {
    setDipilih(id); // langkah 3
    setModeTolak(false);
    setAlasan("");
    setHasil(null);
  }

  async function setujui() {
    if (!p || proses) return;
    setProses(true);
    const h = await setujuiPendaftaran(p.id); // langkah 4–5
    setProses(false);
    setHasil(h);
    if (h.ok) setDipilih(null);
  }

  async function tolak() {
    if (!p || proses) return;
    setProses(true);
    const h = await tolakPendaftaran(p.id, alasan); // alur 4a
    setProses(false);
    setHasil(h);
    if (h.ok) { setDipilih(null); setModeTolak(false); setAlasan(""); }
  }

  return (
    <>
      <JudulHalaman judul="Verifikasi pendaftaran"
        deskripsi="Periksa kelayakan data pendaftaran baru, lalu setujui atau tolak dengan alasan." />

      {hasil && <div className={`note ${hasil.ok ? "ok" : "gagal"}`} role="status">{hasil.pesan}</div>}

      <div className="grid-2">
        <section className="panel flush">
          <KepalaPanel judul="Pendaftaran baru" sub={`${baru.length} menunggu verifikasi`} />
          <div style={{ marginTop: 14 }}>
            {baru.length === 0 ? (
              <div style={{ padding: "0 20px 20px" }}>
                <Kosong judul="Tidak ada pendaftaran baru" isi='Belum ada data berstatus "Menunggu Verifikasi".' />
              </div>
            ) : (
              <div className="tabel-wadah">
                <table className="tabel">
                  <thead><tr><th>ID</th><th>Nama toko</th><th className="sembunyi-hp">Dikirim</th></tr></thead>
                  <tbody>
                    {baru.map((x) => (
                      <tr key={x.id} className="bisa-klik" aria-selected={x.id === dipilih} tabIndex={0} onClick={() => pilih(x.id)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pilih(x.id); } }}>
                        <td className="nowrap"><b className="num">{x.id}</b></td>
                        <td>{x.namaToko}</td>
                        <td className="nowrap sembunyi-hp">{formatWaktu(x.dibuatPada)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="panel lekat">
          {!p ? (
            <Kosong judul="Belum ada data dipilih" isi="Pilih salah satu pendaftaran untuk memeriksa datanya." />
          ) : (
            <>
              <KepalaPanel judul={p.namaToko} aksi={<Lencana status={p.status} />} />
              <dl className="rincian">
                <dt>ID</dt><dd className="num">{p.id}</dd>
                <dt>Kontak</dt><dd>{p.kontak}</dd>
                <dt>Email</dt><dd>{p.email ?? "–"}</dd>
                <dt>Bot token Telegram</dt><dd>{p.botTokenTelegram || "–"}</dd>
                <dt>Nomor WhatsApp bot</dt><dd>{p.nomorWhatsApp || "–"}</dd>
                <dt>Dikirim</dt><dd>{formatWaktu(p.dibuatPada)}</dd>
              </dl>
              {!modeTolak ? (
                <div className="baris-aksi">
                  <button type="button" className="tautan" onClick={() => setModeTolak(true)} disabled={proses}>Tolak pendaftaran</button>
                  <div className="kanan"><button type="button" className="btn" onClick={setujui} disabled={proses}>{proses ? "Menyimpan…" : "Setujui pendaftaran"}</button></div>
                </div>
              ) : (
                <>
                  <hr className="pemisah" />
                  <Kolom id="alasan" label="Alasan penolakan">
                    <textarea id="alasan" className="textarea" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
                  </Kolom>
                  <div className="baris-aksi">
                    <button type="button" className="tautan" onClick={() => setModeTolak(false)}>Batal</button>
                    <div className="kanan">
                      <button type="button" className="btn bahaya" disabled={!alasan.trim() || proses} onClick={tolak}>{proses ? "Menyimpan…" : "Kirim penolakan"}</button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>

      <section className="panel flush" id="riwayat">
        <KepalaPanel judul="Riwayat verifikasi" sub={`${riwayat.length} data`} />
        <div style={{ marginTop: 14 }}>
          {riwayat.length === 0 ? (
            <div style={{ padding: "0 20px 20px" }}><Kosong judul="Belum ada riwayat" /></div>
          ) : (
            <div className="tabel-wadah">
              <table className="tabel">
                <thead><tr><th>ID</th><th>Nama toko</th><th>Status</th><th className="sembunyi-hp">Alasan penolakan</th></tr></thead>
                <tbody>
                  {riwayat.map((x) => (
                    <tr key={x.id}>
                      <td className="nowrap"><b className="num">{x.id}</b></td><td>{x.namaToko}</td>
                      <td className="nowrap"><Lencana status={x.status} /></td><td className="sembunyi-hp">{x.alasanPenolakan ?? "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
