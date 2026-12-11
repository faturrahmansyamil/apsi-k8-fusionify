import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  rpc: vi.fn(),
}));

import { rpc } from "@/lib/supabase";
import {
  bacaCuplikan,
  daftarPelanggan,
  kirimLaporan,
  loginPelanggan,
  muatDariServer,
  perbaruiStatus,
  PESAN_GANGGUAN,
} from "@/lib/klien";
import {
  PESAN_DAFTAR_GAGAL,
  PESAN_LAPORAN_GAGAL,
  PESAN_LOGIN_GAGAL,
  PESAN_PENYIMPANAN_PENUH,
  PESAN_STATUS_GAGAL,
} from "@/lib/sistem";

const rpcMock = vi.mocked(rpc);
const lengkap = {
  namaToko: "Toko A",
  kontak: "081234567890",
  email: "toko.a@contoh.test",
  password: "rahasia-uji-1",
  botTokenTelegram: "123:abc",
  nomorWhatsApp: "",
};

beforeEach(() => {
  rpcMock.mockReset();
});

describe("klien Supabase", () => {
  it("pendaftaran yang belum lengkap tidak memanggil server", async () => {
    const h = await daftarPelanggan({ ...lengkap, namaToko: "" });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.pesan).toBe(PESAN_DAFTAR_GAGAL);
    expect(h.kolom?.namaToko).toBeTruthy();
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("pendaftaran lengkap memanggil apsi_daftar dan membuang hash dari jawaban", async () => {
    rpcMock.mockResolvedValue({
      data: {
        ok: true,
        pesan: "Pendaftaran berhasil dikirim dan menunggu verifikasi Owner/Admin.",
        data: {
          id: "REG-0001",
          namaToko: "Toko A",
          email: "toko.a@contoh.test",
          status: "Menunggu Verifikasi",
          hashPassword: "rahasia-yang-tidak-boleh-tampil",
          garam: "garam",
          alasanPenolakan: null,
        },
      },
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    const h = await daftarPelanggan(lengkap);
    expect(rpcMock).toHaveBeenCalledWith("apsi_daftar", expect.objectContaining({
      p_email: lengkap.email,
      p_nama_toko: lengkap.namaToko,
    }));
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.data.id).toBe("REG-0001");
    expect(JSON.stringify(h.data)).not.toContain("rahasia-yang-tidak-boleh-tampil");
    expect(JSON.stringify(h.data)).not.toContain("garam");
    expect("alasanPenolakan" in h.data).toBe(false);
  });

  it("email yang ditolak server tetap menandai kolom", async () => {
    rpcMock.mockResolvedValue({
      data: {
        ok: false,
        pesan: PESAN_DAFTAR_GAGAL,
        kolom: { email: "Email ini sudah dipakai pendaftaran lain." },
      },
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    const h = await daftarPelanggan(lengkap);
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.kolom?.email).toMatch(/sudah dipakai/);
  });

  it("gangguan jaringan saat daftar memakai pesan koneksi, bukan pesan validasi", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: "Failed to fetch", code: "", details: "", hint: "", name: "AuthRetryableFetchError" },
      count: null,
      status: 0,
      statusText: "",
    });
    const h = await daftarPelanggan(lengkap);
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_GANGGUAN);
  });

  it("login salah mengembalikan pesan use case", async () => {
    rpcMock.mockResolvedValue({
      data: { ok: false, pesan: PESAN_LOGIN_GAGAL },
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    const h = await loginPelanggan(lengkap.email, "salah-sekali");
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_LOGIN_GAGAL);
    expect(rpcMock).toHaveBeenCalledWith("apsi_login_pelanggan", {
      p_email: lengkap.email,
      p_password: "salah-sekali",
    });
  });

  it("login yang gagal tersambung tidak dikira password salah", async () => {
    rpcMock.mockRejectedValue(new Error("network"));
    const h = await loginPelanggan(lengkap.email, lengkap.password);
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_GANGGUAN);
    expect(h.pesan).not.toBe(PESAN_LOGIN_GAGAL);
  });

  it("login berhasil menyimpan token di hasil dan tidak membawa hash", async () => {
    rpcMock.mockResolvedValue({
      data: {
        ok: true,
        pesan: "",
        token: "token-uji",
        data: { id: "PLG-0001", email: lengkap.email, namaToko: "Toko A", hashPassword: "hash", garam: "g" },
      },
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    const h = await loginPelanggan(lengkap.email, lengkap.password);
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.token).toBe("token-uji");
    expect(JSON.stringify(h.data)).not.toContain("hash");
  });

  it("laporan tanpa deskripsi tidak memanggil server", async () => {
    const h = await kirimLaporan("token", { kategori: "Lainnya", deskripsi: "  " });
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.pesan).toBe(PESAN_LAPORAN_GAGAL);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("bukti yang terlalu besar ditolak sebelum dikirim", async () => {
    const h = await kirimLaporan("token", {
      kategori: "Lainnya",
      deskripsi: "kronologi",
      buktiData: "x".repeat(2_000_001),
    });
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_PENYIMPANAN_PENUH);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("simulasi gangguan koneksi tidak menulis status", async () => {
    const h = await perbaruiStatus("token", "TKT-0001", "Diproses", "", { gangguanKoneksi: true });
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_STATUS_GAGAL);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("gagal simpan status karena jaringan memakai pesan UC-06", async () => {
    rpcMock.mockRejectedValue(new Error("network"));
    const h = await perbaruiStatus("token", "TKT-0001", "Selesai", "catatan");
    expect(h.ok).toBe(false);
    expect(h.pesan).toBe(PESAN_STATUS_GAGAL);
    expect(rpcMock).toHaveBeenCalledWith("apsi_perbarui_status", expect.objectContaining({
      p_token: "token",
      p_nomor_tiket: "TKT-0001",
      p_status: "Selesai",
    }));
  });

  it("cuplikan admin dan pelanggan dibaca, peran lain ditolak", () => {
    const admin = bacaCuplikan({
      ok: true,
      peran: "admin",
      admin: { id: "ADM-0001", nama: "Owner", email: "admin@fusionify.test", hashPassword: "x" },
      pelanggan: [{ id: "PLG-0001", email: "a@b.c", hash_password: "y" }],
      laporan: [],
      notifikasi: [{ id: "NTF-0001", judul: "Verifikasi pendaftaran berhasil" }],
    });
    expect(admin.ok).toBe(true);
    if (!admin.ok) return;
    expect(admin.cuplikan.peran).toBe("admin");
    expect(admin.cuplikan.pelangganAktif).toBeNull();
    expect(JSON.stringify(admin.cuplikan)).not.toContain("hash");

    const pelanggan = bacaCuplikan({
      ok: true,
      peran: "pelanggan",
      pelangganAktif: { id: "PLG-0001", namaToko: "Toko A", email: "a@b.c" },
      laporan: [{ nomorTiket: "TKT-0001", status: "Menunggu" }],
    });
    expect(pelanggan.ok).toBe(true);
    if (!pelanggan.ok) return;
    expect(pelanggan.cuplikan.laporan).toHaveLength(1);
    expect(pelanggan.cuplikan.admin).toBeNull();

    expect(bacaCuplikan({ ok: false, pesan: "Sesi tidak berlaku.", kode: "sesi" })).toEqual({
      ok: false,
      pesan: "Sesi tidak berlaku.",
      kode: "sesi",
    });
    expect(bacaCuplikan({ ok: true, peran: "tamu" }).ok).toBe(false);
  });

  it("muat tanpa token tidak memanggil server", async () => {
    const h = await muatDariServer("");
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.kode).toBe("sesi");
    expect(rpcMock).not.toHaveBeenCalled();
  });
});
