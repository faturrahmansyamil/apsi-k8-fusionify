import { ReactNode } from "react";

/** Kepala halaman: label UC + judul di kiri, tombol utama di kanan atas sejajar judul. */
export function JudulHalaman({ uc, judul, deskripsi, aksi }: { uc: string; judul: string; deskripsi?: string; aksi?: ReactNode }) {
  return (
    <header className="kepala-halaman">
      <div>
        <span className="kicker">{uc}</span>
        <h1>{judul}<span className="titik">.</span></h1>
        {deskripsi && <p>{deskripsi}</p>}
      </div>
      {aksi && <div className="aksi">{aksi}</div>}
    </header>
  );
}

/** Kepala panel: judul kiri, tombol panel di kanan. */
export function KepalaPanel({ judul, sub, aksi }: { judul: string; sub?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="panel-kepala">
      <div>
        <h2>{judul}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {aksi}
    </div>
  );
}

export function Kolom({ label, bantu, salah, id, children }: { label: string; bantu?: string; salah?: string; id: string; children: ReactNode }) {
  return (
    <div className="kolom">
      <label className="label" htmlFor={id}>
        {label} {bantu && <span className="bantu">{bantu}</span>}
      </label>
      {children}
      {salah && <span className="salah" id={`${id}-salah`}>{salah}</span>}
    </div>
  );
}

export function Lencana({ status }: { status: string }) {
  return <span className={`chip ${status.replace(/ /g, "-")}`}>{status}</span>;
}

export function Kosong({ judul, isi, aksi }: { judul: string; isi?: string; aksi?: ReactNode }) {
  return (
    <div className="kosong">
      <b>{judul}</b>
      {isi && <span>{isi}</span>}
      {aksi}
    </div>
  );
}

export const formatWaktu = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
