# Sistem Pendaftaran dan Penanganan Kendala Pelanggan, Draft Aplikasi APSI Kelompok 8

PT Fusionify Digital Store. Nama sistem mengikuti Proses 0 (Context Diagram) di Laporan 5; nama perusahaan di doc masih tertulis "PT Fusionify Digital Group" dan perlu disamakan.
Alur mengikuti tabel Use Case final di Laporan 4 (Activity Diagram) dan data store di Laporan 5 (DFD).

## Menjalankan

```
npm install
npm run dev      # buka http://localhost:3000
npm test         # tes logika use case dan klien Supabase (RPC di-mock)
npm run build
```

## Versi online (GitHub Pages)

https://faturrahmansyamil.github.io/apsi-k8-fusionify/

Setiap push ke branch `main`, GitHub Actions (`.github/workflows/deploy.yml`) menjalankan tes, membangun versi statis (`out/`), lalu memasangnya ke GitHub Pages. Data pendaftaran, pelanggan, laporan, dan notifikasi disimpan di Supabase (proyek yang sama dengan aplikasi lain, tabel khusus `apsi_`). Satu pendaftaran dari ponsel langsung terlihat di laptop admin. Sebelum versi ini dipakai, jalankan `supabase/migrations/20261211170500_apsi_init.sql` lalu `supabase/migrations/20261211172200_apsi_kosongkan_where.sql` di SQL Editor Supabase. Tidak perlu mengubah Auth atau pengaturan proyek.

## Peta Use Case → halaman → kode

Halaman dipisah per aktor (revisi asdos). Halaman publik dan pelanggan tidak punya tautan ke halaman Owner/Admin; admin masuk lewat alamat `/admin/masuk`.

| UC | Halaman | Aktor | Logika (`lib/`) | Alur gagal |
|---|---|---|---|---|
| UC-01 Daftar Pelanggan (revisi) | `/daftar` | Pelanggan UMKM | `daftarPelanggan` | 5a: kolom wajib kosong → tidak masuk D1, kolom ditandai, "Pendaftaran gagal, data belum lengkap" |
| UC-02 Verifikasi Pendaftaran | `/admin/verifikasi` | Owner/Admin | `setujuiPendaftaran`, `tolakPendaftaran` | 4a: tolak + alasan → D1 "Ditolak", tidak masuk D2, info ditolak + alasan |
| UC-03 Akses Panduan Bot | `/pelanggan/panduan` | Pelanggan UMKM | `ambilMateri` (`lib/panduan.ts`) | 4a: materi belum tersedia → "Materi tidak dapat ditampilkan", kembali ke daftar |
| UC-04 Kirim Laporan Kendala | `/pelanggan/laporan` | Pelanggan UMKM | `kirimLaporan` | 5a: kolom wajib kosong → tidak disimpan ke D3, "Info laporan belum lengkap" |
| UC-05 Lihat Dashboard Kendala | `/admin/dashboard` | Owner/Admin | `daftarLaporan`, `detailLaporan` | 2a: D3 kosong → "Belum ada laporan kendala" |
| UC-06 Perbarui Status Laporan | `/admin/dashboard` (panel rincian) | Owner/Admin | `perbaruiStatus` | 5a: gagal simpan → perubahan tidak tersimpan ke D3, minta simpan ulang |
| UC-07 Lihat Status Laporan | `/pelanggan/riwayat` (menu Riwayat Laporan) | Pelanggan UMKM | `daftarLaporanPelanggan` | 2a: belum pernah melapor → "Belum ada laporan kendala" |
| UC-08 Login Pelanggan | `/masuk` → `/pelanggan` | Pelanggan UMKM | `loginPelanggan` (cek ke D2) | 5a: "Email atau password salah" |
| UC-09 Login Owner/Admin | `/admin/masuk` → `/admin` | Owner/Admin | `loginAdmin` (cek ke D4) | 5a: "Email atau password salah" |

Data store (Supabase, schema `public`, hanya objek `apsi_`): pendaftaran, pelanggan, laporan, notifikasi, sesi, admin. Browser hanya memanggil fungsi RPC; RLS menyala dan tidak ada policy anon. Password di-hash di Postgres (`pgcrypto` `crypt` / `gen_salt('bf')`) dan tidak dikirim balik ke browser. Token sesi saja yang tinggal di browser.

## Akun Owner/Admin contoh (khusus demo)

Akun admin "dibuat langsung di sistem" (bukan lewat UC-01). Migration mengisi satu akun contoh yang sama dengan `ADMIN_DEMO` di `lib/demo.ts`: email `admin@fusionify.test`, password `admin123`. Halaman login admin: `/admin/masuk`. Tombol "Kosongkan semua data" di beranda admin menghapus data APSI di server lalu membuat ulang akun ini.

## Keputusan yang perlu dikonfirmasi kelompok

- **Kolom wajib UC-01**: nama toko, kontak, email, password, dan bot token Telegram *atau* nomor WhatsApp. Kontak tetap diisi untuk dihubungi; login memakai email.
- **Saran (belum ada di tabel UC-01)**: format email dicek, dan email yang sudah dipakai pendaftaran lain ditolak (kecuali pendaftaran lama berstatus Ditolak, supaya bisa mengajukan ulang). Kalau disetujui, tambahkan ke UC-01 alur 5a.
- **Pelanggan yang belum diverifikasi** belum ada di D2, jadi login-nya ditolak dengan pesan UC-08 5a.
- **Isi beranda pelanggan dan beranda Owner/Admin** (UC-08/09 langkah 6) adalah saran: ringkasan laporan milik sendiri untuk pelanggan; ringkasan D1/D2/D3 untuk admin.
- **Kolom wajib UC-04**: kategori dan deskripsi kronologi. Bukti pendukung opsional.
- **Kategori kendala**: Payment gateway, Produk terkirim ganda, Lainnya.
- **Isi materi panduan** di `lib/panduan.ts` masih kerangka contoh.

## Yang masih simulasi (sebut di video demo)

- Login memakai akun aplikasi sendiri (bukan Supabase Auth). Password dicek di database.
- Notifikasi ke pelanggan (UC-02) hanya dicatat di menu Notifikasi, belum dikirim ke WhatsApp/Telegram. Pelanggan hanya melihat notifikasinya sendiri; Owner/Admin melihat log semua pesan.
- Bukti pendukung (UC-04): nama file dan isi gambar/PDF kecil (gambar diperkecil, PDF maksimal 1 MB) tersimpan bersama laporan.
- Gangguan koneksi (UC-06 5a): dipicu lewat centang di beranda admin atau di panel rincian dashboard. Centang itu hanya di browser penguji.

## Desain

Mengikuti DESIGN.md FUSIONIFY UI (github.com/FUSIONIFY-ID/Fusionify_UI), bagian "Aplikasi": halaman masuk dengan panel biru bersegel di kiri dan form di kanan, sidebar dengan menu aktif kapsul biru, gaya stiker (garis 2px, bayangan pejal), mode padat untuk layar kerja. Token warna disalin dari `css/tokens.css` kit itu tanpa warna baru. Huruf Afacad Flux, Sansation, dan Exo 2 (SIL OFL) disimpan di `app/fonts/`; wordmark dan segel resmi di `aset/`. **Maskot FUSIONIFY tidak dipakai** (keputusan kelompok).

Tata letak tombol dikunci: tombol utama halaman biru di kanan atas sejajar judul; tombol panel di kanan kepala panel; tombol form di kanan bawah dengan tautan sekunder di kiri bawah; Keluar di bawah sidebar; tombol bahaya merah dan tidak pernah di posisi tombol utama.

Mode gelap mengikuti setelan perangkat; tombol bulan/matahari menyimpan pilihan.

## Struktur

```
app/                 halaman publik (beranda, daftar, masuk)
app/pelanggan/       halaman Pelanggan UMKM (beranda, panduan, laporan, riwayat, notifikasi)
app/admin/           halaman Owner/Admin (masuk, beranda, verifikasi, dashboard, notifikasi)
app/fonts/           huruf FUSIONIFY UI
aset/                wordmark dan segel FUSIONIFY
components/          kerangka per aktor, halaman masuk, komponen UI
lib/types.ts         struktur pendaftaran, pelanggan, laporan, admin, notifikasi
lib/sistem.ts        logika UC untuk tes memori, plus validasi formulir
lib/klien.ts         panggilan RPC Supabase yang dipakai aplikasi
lib/supabase.ts      URL, kunci publishable, dan klien browser
lib/panduan.ts       materi UC-03 (statis, tanpa data store)
supabase/migrations  SQL yang dijalankan manual di Supabase
tests/               tes alur use case dan klien (RPC di-mock)
```
