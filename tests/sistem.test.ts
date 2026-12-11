import { beforeEach, describe, expect, it } from "vitest";
import { penyimpananMemori, Penyimpanan } from "@/lib/penyimpanan";
import {
  buatAkunAdmin,
  bacaD1, bacaD2, bacaD3, bacaNotifikasi, daftarLaporan, daftarPelanggan, daftarPendaftaranBaru,
  detailLaporan, kirimLaporan, perbaruiStatus, PESAN_DAFTAR_GAGAL, PESAN_LAPORAN_GAGAL,
  PESAN_STATUS_GAGAL, setujuiPendaftaran, tolakPendaftaran, loginPelanggan, loginAdmin, PESAN_LOGIN_GAGAL,
  daftarLaporanPelanggan, bacaD4,
} from "@/lib/sistem";
import { ADMIN_DEMO, siapkanAdminAwal } from "@/lib/demo";
import { ambilMateri, PESAN_MATERI_GAGAL } from "@/lib/panduan";

let st: Penyimpanan;
beforeEach(() => { st = penyimpananMemori(); });

const lengkap = { namaToko: "Toko A", kontak: "081234567890", email: "toko.a@contoh.test", password: "rahasia-uji-1", botTokenTelegram: "123:abc", nomorWhatsApp: "" };

async function pelangganAktif(data = lengkap) {
  const r = await await daftarPelanggan(st, data);
  if (!r.ok) throw new Error();
  const v = setujuiPendaftaran(st, r.data.id);
  if (!v.ok) throw new Error();
  return v.data;
}

describe("UC-01 Daftar Pelanggan", () => {
  it("data lengkap tersimpan di D1 dengan status Menunggu Verifikasi", async () => {
    const h = await daftarPelanggan(st, lengkap);
    expect(h.ok).toBe(true);
    expect(bacaD1(st)).toHaveLength(1);
    expect(bacaD1(st)[0].status).toBe("Menunggu Verifikasi");
  });

  it("nomor WhatsApp saja (tanpa bot token) juga dianggap lengkap", async () => {
    const h = await daftarPelanggan(st, { ...lengkap, botTokenTelegram: "", nomorWhatsApp: "089912345678" });
    expect(h.ok).toBe(true);
  });

  it("kontak dan nomor WhatsApp menolak huruf dan panjang di luar 8-15 digit", async () => {
    const huruf = await daftarPelanggan(st, { ...lengkap, kontak: "abcd" });
    expect(huruf.ok).toBe(false);
    if (huruf.ok) return;
    expect(huruf.kolom?.kontak).toBe("Kontak hanya boleh angka (8-15 digit) dan boleh diawali +.");
    expect(huruf.pesan).toBe(PESAN_DAFTAR_GAGAL);
    expect(bacaD1(st)).toHaveLength(0);

    const waHuruf = await daftarPelanggan(st, { ...lengkap, nomorWhatsApp: "abcd" });
    expect(waHuruf.ok).toBe(false);
    if (waHuruf.ok) return;
    expect(waHuruf.kolom?.nomorWhatsApp).toBe("Nomor WhatsApp hanya boleh angka (8-15 digit) dan boleh diawali +.");
    expect(waHuruf.kolom?.botTokenTelegram).toBeUndefined();
    expect(bacaD1(st)).toHaveLength(0);

    expect((await daftarPelanggan(st, { ...lengkap, kontak: "0812345" })).ok).toBe(false);
    expect((await daftarPelanggan(st, { ...lengkap, kontak: "0812345678901234" })).ok).toBe(false);
    expect((await daftarPelanggan(st, { ...lengkap, kontak: "+1234567" })).ok).toBe(false);
    expect((await daftarPelanggan(st, { ...lengkap, kontak: "0812-345678" })).ok).toBe(false);
    expect(bacaD1(st)).toHaveLength(0);

    expect((await daftarPelanggan(st, { ...lengkap, kontak: "12345678" })).ok).toBe(true);
    expect((await daftarPelanggan(st, { ...lengkap, email: "batas@contoh.test", kontak: "+6281234567890" })).ok).toBe(true);
    expect((await daftarPelanggan(st, { ...lengkap, email: "panjang@contoh.test", kontak: " 081234567890123 " })).ok).toBe(true);
  });

  it("nomor WhatsApp tetap opsional bila token Telegram diisi", async () => {
    expect((await daftarPelanggan(st, { ...lengkap, nomorWhatsApp: "" })).ok).toBe(true);
    expect((await daftarPelanggan(st, { ...lengkap, email: "wa@contoh.test", nomorWhatsApp: "+628111111111" })).ok).toBe(true);
    const kosong = await daftarPelanggan(st, { ...lengkap, email: "kosong@contoh.test", botTokenTelegram: "", nomorWhatsApp: "" });
    expect(kosong.ok).toBe(false);
    if (kosong.ok) return;
    expect(kosong.kolom?.nomorWhatsApp).toBe("Isi bot token Telegram atau nomor WhatsApp.");

    const hurufTanpaToken = await daftarPelanggan(st, { ...lengkap, email: "format@contoh.test", botTokenTelegram: "", nomorWhatsApp: "abcd" });
    expect(hurufTanpaToken.ok).toBe(false);
    if (hurufTanpaToken.ok) return;
    expect(hurufTanpaToken.kolom?.nomorWhatsApp).toBe("Nomor WhatsApp hanya boleh angka (8-15 digit) dan boleh diawali +.");
    expect(hurufTanpaToken.kolom?.botTokenTelegram).toBeUndefined();
    expect(bacaD1(st)).toHaveLength(2);
  });

  it("5a: kolom wajib kosong, data tidak masuk D1 dan kolom ditandai", async () => {
    const h = await daftarPelanggan(st, { ...lengkap, kontak: "", email: "", password: "", botTokenTelegram: " ", nomorWhatsApp: "" });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.pesan).toBe(PESAN_DAFTAR_GAGAL);
    expect(Object.keys(h.kolom ?? {})).toEqual(expect.arrayContaining(["kontak", "email", "password", "botTokenTelegram", "nomorWhatsApp"]));
    expect(bacaD1(st)).toHaveLength(0);
  });

  it("5a lalu kirim ulang dengan data lengkap berhasil", async () => {
    await daftarPelanggan(st, { ...lengkap, namaToko: "" });
    expect((await daftarPelanggan(st, lengkap)).ok).toBe(true);
    expect(bacaD1(st)).toHaveLength(1);
  });
});

describe("UC-02 Verifikasi Pendaftaran", () => {
  it("disetujui: D1 Terverifikasi, masuk D2, info verifikasi dikirim", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    expect(daftarPendaftaranBaru(st)).toHaveLength(1);
    const h = setujuiPendaftaran(st, r.data.id);
    expect(h.ok).toBe(true);
    expect(bacaD1(st)[0].status).toBe("Terverifikasi");
    expect(bacaD2(st)).toHaveLength(1);
    expect(bacaNotifikasi(st)[0].judul).toMatch(/berhasil/);
    expect(bacaNotifikasi(st)[0].idPendaftaran).toBe(r.data.id);
    expect(daftarPendaftaranBaru(st)).toHaveLength(0);
  });

  it("4a ditolak: D1 Ditolak + alasan, tidak masuk D2, info ditolak + alasan dikirim", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    const h = tolakPendaftaran(st, r.data.id, "Bot Token tidak valid");
    expect(h.ok).toBe(true);
    expect(bacaD1(st)[0].status).toBe("Ditolak");
    expect(bacaD1(st)[0].alasanPenolakan).toBe("Bot Token tidak valid");
    expect(bacaD2(st)).toHaveLength(0);
    expect(bacaNotifikasi(st)[0].isi).toContain("Bot Token tidak valid");
  });

  it("tolak tanpa alasan tidak mengubah D1", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    expect(tolakPendaftaran(st, r.data.id, "  ").ok).toBe(false);
    expect(bacaD1(st)[0].status).toBe("Menunggu Verifikasi");
  });

  it("pendaftaran yang sudah diverifikasi tidak bisa diverifikasi lagi", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    setujuiPendaftaran(st, r.data.id);
    expect(setujuiPendaftaran(st, r.data.id).ok).toBe(false);
    expect(bacaD2(st)).toHaveLength(1);
  });
});

describe("UC-03 Akses Panduan Bot", () => {
  it("materi tersedia ditampilkan", async () => {
    expect(ambilMateri("menghubungkan-bot-telegram").ok).toBe(true);
  });
  it("4a: materi belum tersedia memberi pesan tidak dapat ditampilkan", async () => {
    const h = ambilMateri("video-pengenalan-panel-admin");
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_MATERI_GAGAL);
  });
});

describe("UC-04 Kirim Laporan Kendala", () => {
  it("laporan lengkap tersimpan di D3 dengan nomor tiket dan status Menunggu", async () => {
    const p = await pelangganAktif();
    const h = kirimLaporan(st, p.id, { kategori: "Payment gateway", deskripsi: "Pembayaran gagal" });
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.data.nomorTiket).toBe("TKT-0001");
    expect(h.data.status).toBe("Menunggu");
    expect(bacaD3(st)).toHaveLength(1);
  });

  it("5a: deskripsi kosong, tidak disimpan ke D3", async () => {
    const p = await pelangganAktif();
    const h = kirimLaporan(st, p.id, { kategori: "Produk terkirim ganda", deskripsi: "" });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.pesan).toBe(PESAN_LAPORAN_GAGAL);
    expect(h.kolom?.deskripsi).toBeTruthy();
    expect(bacaD3(st)).toHaveLength(0);
  });

  it("pelanggan yang tidak ada di D2 tidak bisa mengirim laporan", async () => {
    expect(kirimLaporan(st, "PLG-9999", { kategori: "Lainnya", deskripsi: "x" }).ok).toBe(false);
  });
});

describe("UC-05 Lihat Dashboard Kendala", () => {
  it("2a: D3 kosong", async () => {
    expect(daftarLaporan(st)).toHaveLength(0);
  });
  it("menampilkan daftar dan detail dari D3", async () => {
    const p = await pelangganAktif();
    kirimLaporan(st, p.id, { kategori: "Lainnya", deskripsi: "a" });
    kirimLaporan(st, p.id, { kategori: "Lainnya", deskripsi: "b" });
    expect(daftarLaporan(st).map((l) => l.nomorTiket)).toEqual(["TKT-0002", "TKT-0001"]);
    expect(detailLaporan(st, "TKT-0001")?.deskripsi).toBe("a");
  });
});

describe("UC-06 Perbarui Status Laporan", () => {
  it("status dan catatan tersimpan ke D3", async () => {
    const p = await pelangganAktif();
    kirimLaporan(st, p.id, { kategori: "Lainnya", deskripsi: "a" });
    const h = perbaruiStatus(st, "TKT-0001", "Selesai", "Sudah diperbaiki");
    expect(h.ok).toBe(true);
    expect(bacaD3(st)[0].status).toBe("Selesai");
    expect(bacaD3(st)[0].catatan).toBe("Sudah diperbaiki");
  });

  it("5a: gagal simpan, perubahan tidak tersimpan ke D3, lalu simpan ulang berhasil", async () => {
    const p = await pelangganAktif();
    kirimLaporan(st, p.id, { kategori: "Lainnya", deskripsi: "a" });
    const gagal = perbaruiStatus(st, "TKT-0001", "Diproses", "", { gangguanKoneksi: true });
    expect(gagal.ok).toBe(false);
    expect(gagal.pesan).toBe(PESAN_STATUS_GAGAL);
    expect(bacaD3(st)[0].status).toBe("Menunggu");
    expect(perbaruiStatus(st, "TKT-0001", "Diproses", "").ok).toBe(true);
    expect(bacaD3(st)[0].status).toBe("Diproses");
  });

  it("status di luar Menunggu/Diproses/Selesai ditolak", async () => {
    const p = await pelangganAktif();
    kirimLaporan(st, p.id, { kategori: "Lainnya", deskripsi: "a" });
    expect(perbaruiStatus(st, "TKT-0001", "Batal" as never, "").ok).toBe(false);
  });
});


describe("UC-01 revisi: email dan password", () => {
  it("password tidak disimpan apa adanya di D1", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    expect(JSON.stringify(bacaD1(st))).not.toContain(lengkap.password);
    expect(bacaD1(st)[0].email).toBe(lengkap.email);
  });
  it("format email salah ditandai", async () => {
    const h = await daftarPelanggan(st, { ...lengkap, email: "bukan-email" });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.kolom?.email).toBeTruthy();
  });
  it("password kurang dari 8 karakter ditolak dan tidak masuk D1", async () => {
    const h = await daftarPelanggan(st, { ...lengkap, password: "a" });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.kolom?.password).toBe("Password minimal 8 karakter.");
    expect(bacaD1(st)).toHaveLength(0);
    expect((await daftarPelanggan(st, { ...lengkap, password: "1234567" })).ok).toBe(false);
    expect((await daftarPelanggan(st, { ...lengkap, password: "12345678" })).ok).toBe(true);
  });
  it("email yang sudah dipakai ditolak, kecuali pendaftaran lama ditolak", async () => {
    const r = await daftarPelanggan(st, lengkap);
    if (!r.ok) throw new Error();
    expect((await daftarPelanggan(st, lengkap)).ok).toBe(false);
    tolakPendaftaran(st, r.data.id, "Data salah");
    expect((await daftarPelanggan(st, lengkap)).ok).toBe(true);
  });
});

describe("UC-07 Lihat Status Laporan", () => {
  it("2a: pelanggan belum pernah mengirim laporan", async () => {
    const p = await pelangganAktif();
    expect(daftarLaporanPelanggan(st, p.id)).toHaveLength(0);
  });
  it("hanya laporan milik pelanggan itu yang tampil, dengan status terbaru", async () => {
    const a = await pelangganAktif();
    const b = await pelangganAktif({ ...lengkap, namaToko: "Toko B", email: "toko.b@contoh.test" });
    kirimLaporan(st, a.id, { kategori: "Lainnya", deskripsi: "punya A" });
    kirimLaporan(st, b.id, { kategori: "Lainnya", deskripsi: "punya B" });
    perbaruiStatus(st, "TKT-0001", "Diproses", "");
    const milikA = daftarLaporanPelanggan(st, a.id);
    expect(milikA.map((l) => l.deskripsi)).toEqual(["punya A"]);
    expect(milikA[0].status).toBe("Diproses");
  });
});

describe("UC-08 Login Pelanggan", () => {
  it("email dan password benar: masuk, dicek ke D2", async () => {
    const p = await pelangganAktif();
    const h = await loginPelanggan(st, "TOKO.A@contoh.test ", lengkap.password);
    expect(h.ok).toBe(true);
    if (h.ok) expect(h.data.id).toBe(p.id);
  });
  it("5a: password salah", async () => {
    await pelangganAktif();
    const h = await loginPelanggan(st, lengkap.email, "salah");
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_LOGIN_GAGAL);
  });
  it("5a: pendaftaran yang belum diverifikasi belum ada di D2, jadi belum bisa masuk", async () => {
    await daftarPelanggan(st, lengkap);
    expect((await loginPelanggan(st, lengkap.email, lengkap.password)).ok).toBe(false);
  });
  it("akun admin tidak bisa dipakai di login pelanggan", async () => {
    await siapkanAdminAwal(st);
    expect((await loginPelanggan(st, ADMIN_DEMO.email, ADMIN_DEMO.password)).ok).toBe(false);
  });
});

describe("UC-09 Login Owner/Admin", () => {
  it("akun admin awal dibuat sekali di D4", async () => {
    await siapkanAdminAwal(st);
    await siapkanAdminAwal(st);
    expect(bacaD4(st)).toHaveLength(1);
  });
  it("email dan password benar: masuk, dicek ke D4", async () => {
    await siapkanAdminAwal(st);
    expect((await loginAdmin(st, ADMIN_DEMO.email, ADMIN_DEMO.password)).ok).toBe(true);
  });
  it("akun demo dari password lama ikut diperbarui, data D4 lain tetap", async () => {
    await buatAkunAdmin(st, ADMIN_DEMO.nama, ADMIN_DEMO.email, "password-lama");
    await buatAkunAdmin(st, "Admin Lain", "lain@fusionify.test", "rahasia");
    await siapkanAdminAwal(st);
    expect(bacaD4(st)).toHaveLength(2);
    expect((await loginAdmin(st, ADMIN_DEMO.email, ADMIN_DEMO.password)).ok).toBe(true);
    expect((await loginAdmin(st, ADMIN_DEMO.email, "password-lama")).ok).toBe(false);
    expect((await loginAdmin(st, "lain@fusionify.test", "rahasia")).ok).toBe(true);
  });
  it("5a: data login salah", async () => {
    await siapkanAdminAwal(st);
    const h = await loginAdmin(st, ADMIN_DEMO.email, "salah");
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_LOGIN_GAGAL);
  });
  it("akun pelanggan tidak bisa dipakai di login admin", async () => {
    await pelangganAktif();
    expect((await loginAdmin(st, lengkap.email, lengkap.password)).ok).toBe(false);
  });
});
