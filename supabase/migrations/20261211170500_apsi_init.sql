-- APSI Kelompok 8: data pendaftaran, pelanggan, laporan, notifikasi, dan sesi.
-- Hanya membuat objek berawalan apsi_ di schema public, plus pemakaian pgcrypto.
-- Tidak membaca atau mengubah tabel aplikasi lain
-- (sellers, customers, products, orders, order_items, delivery_zones, skema referral).
-- Tidak memakai Supabase Auth. Akun tetap milik aplikasi ini.
-- Browser (peran anon) hanya boleh memanggil fungsi RPC di bawah; tabel dikunci RLS tanpa policy.
-- Berkas ini idempotent sejauh masuk akal: aman dijalankan ulang di SQL Editor.
-- Postgres 17. Pemilik fungsi (postgres) melewati RLS; anon tidak.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table if not exists public.apsi_admin (
  id text primary key,
  nama text not null,
  email text not null,
  hash_password text not null,
  dibuat_pada timestamptz not null default now()
);

create table if not exists public.apsi_pendaftaran (
  id text primary key,
  nama_toko text not null,
  kontak text not null,
  email text not null,
  hash_password text not null,
  bot_token_telegram text not null default '',
  nomor_whatsapp text not null default '',
  status text not null check (status in ('Menunggu Verifikasi', 'Terverifikasi', 'Ditolak')),
  alasan_penolakan text,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create table if not exists public.apsi_pelanggan (
  id text primary key,
  id_pendaftaran text not null references public.apsi_pendaftaran (id),
  nama_toko text not null,
  kontak text not null,
  email text not null,
  hash_password text not null,
  bot_token_telegram text not null default '',
  nomor_whatsapp text not null default '',
  aktif_sejak timestamptz not null default now()
);

create table if not exists public.apsi_laporan (
  nomor_tiket text primary key,
  id_pelanggan text not null references public.apsi_pelanggan (id),
  nama_toko text not null,
  kategori text not null,
  deskripsi text not null,
  bukti text,
  bukti_data text,
  status text not null check (status in ('Menunggu', 'Diproses', 'Selesai')),
  catatan text,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint apsi_laporan_bukti_ukuran check (bukti_data is null or char_length(bukti_data) <= 2000000)
);

create table if not exists public.apsi_notifikasi (
  id text primary key,
  id_pendaftaran text not null references public.apsi_pendaftaran (id),
  tujuan text not null,
  nama_toko text not null,
  judul text not null,
  isi text not null,
  waktu timestamptz not null default now()
);

create table if not exists public.apsi_sesi (
  token text primary key,
  peran text not null check (peran in ('admin', 'pelanggan')),
  id_admin text references public.apsi_admin (id) on delete cascade,
  id_pelanggan text references public.apsi_pelanggan (id) on delete cascade,
  dibuat_pada timestamptz not null default now(),
  kedaluwarsa timestamptz not null,
  constraint apsi_sesi_peran_isi check (
    (peran = 'admin' and id_admin is not null and id_pelanggan is null)
    or (peran = 'pelanggan' and id_pelanggan is not null and id_admin is null)
  )
);

create unique index if not exists apsi_admin_email_unik on public.apsi_admin (lower(email));
create unique index if not exists apsi_pelanggan_email_unik on public.apsi_pelanggan (lower(email));
create index if not exists apsi_pendaftaran_email_idx on public.apsi_pendaftaran (lower(email));
create index if not exists apsi_laporan_pelanggan_idx on public.apsi_laporan (id_pelanggan);
create index if not exists apsi_notifikasi_pendaftaran_idx on public.apsi_notifikasi (id_pendaftaran);
create index if not exists apsi_sesi_kedaluwarsa_idx on public.apsi_sesi (kedaluwarsa);

comment on table public.apsi_admin is 'APSI Kelompok 8: akun Owner/Admin. Bukan tabel aplikasi lain.';
comment on table public.apsi_pendaftaran is 'APSI Kelompok 8: data pendaftaran (D1).';
comment on table public.apsi_pelanggan is 'APSI Kelompok 8: pelanggan terverifikasi (D2).';
comment on table public.apsi_laporan is 'APSI Kelompok 8: laporan kendala (D3), termasuk bukti berupa data URL.';
comment on table public.apsi_notifikasi is 'APSI Kelompok 8: log notifikasi simulasi.';
comment on table public.apsi_sesi is 'APSI Kelompok 8: token sesi aplikasi (bukan Supabase Auth).';

-- RLS menyala dan tidak ada policy untuk anon/authenticated.
-- SECURITY DEFINER berjalan sebagai pemilik (postgres) yang melewati RLS.
-- Jangan FORCE ROW LEVEL SECURITY: itu akan mengunci fungsi pemilik juga.
alter table public.apsi_admin enable row level security;
alter table public.apsi_pendaftaran enable row level security;
alter table public.apsi_pelanggan enable row level security;
alter table public.apsi_laporan enable row level security;
alter table public.apsi_notifikasi enable row level security;
alter table public.apsi_sesi enable row level security;

revoke all on table public.apsi_admin from public, anon, authenticated, service_role;
revoke all on table public.apsi_pendaftaran from public, anon, authenticated, service_role;
revoke all on table public.apsi_pelanggan from public, anon, authenticated, service_role;
revoke all on table public.apsi_laporan from public, anon, authenticated, service_role;
revoke all on table public.apsi_notifikasi from public, anon, authenticated, service_role;
revoke all on table public.apsi_sesi from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Pembantu. Tidak di-GRANT ke anon. Dipanggil dari fungsi SECURITY DEFINER.
-- ---------------------------------------------------------------------------

create or replace function public.apsi_waktu(p_waktu timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select to_char(p_waktu at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;

-- pgcrypto di Supabase biasanya ada di schema extensions. Jika belum, CREATE EXTENSION di atas memasangnya di public.
create or replace function public.apsi_hash_sandi(p_sandi text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if to_regprocedure('extensions.gen_salt(text,integer)') is not null then
    return extensions.crypt(p_sandi, extensions.gen_salt('bf', 8));
  end if;
  if to_regprocedure('public.gen_salt(text,integer)') is not null then
    return public.crypt(p_sandi, public.gen_salt('bf', 8));
  end if;
  raise exception 'Ekstensi pgcrypto tidak ditemukan. Aktifkan pgcrypto, lalu jalankan ulang berkas ini.';
end;
$$;

create or replace function public.apsi_cocok_sandi(p_sandi text, p_hash text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce(p_sandi, '') = '' or coalesce(p_hash, '') = '' then
    return false;
  end if;
  if to_regprocedure('extensions.crypt(text,text)') is not null then
    return p_hash = extensions.crypt(p_sandi, p_hash);
  end if;
  if to_regprocedure('public.crypt(text,text)') is not null then
    return p_hash = public.crypt(p_sandi, p_hash);
  end if;
  raise exception 'Ekstensi pgcrypto tidak ditemukan. Aktifkan pgcrypto, lalu jalankan ulang berkas ini.';
end;
$$;

create or replace function public.apsi_token_baru()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if to_regprocedure('extensions.gen_random_bytes(integer)') is not null then
    return encode(extensions.gen_random_bytes(32), 'hex');
  end if;
  if to_regprocedure('public.gen_random_bytes(integer)') is not null then
    return encode(public.gen_random_bytes(32), 'hex');
  end if;
  raise exception 'Ekstensi pgcrypto tidak ditemukan. Aktifkan pgcrypto, lalu jalankan ulang berkas ini.';
end;
$$;

-- Kunci transaksi yang sama untuk semua tulis, supaya nomor tiket dan email tidak bentrok.
create or replace function public.apsi_kunci()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(4815162342);
end;
$$;

create or replace function public.apsi_id_berikut(p_awalan text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  perform public.apsi_kunci();
  if p_awalan = 'REG' then
    select coalesce(max((regexp_match(id, '^REG-([0-9]+)$'))[1]::integer), 0) + 1
      into n from public.apsi_pendaftaran;
  elsif p_awalan = 'PLG' then
    select coalesce(max((regexp_match(id, '^PLG-([0-9]+)$'))[1]::integer), 0) + 1
      into n from public.apsi_pelanggan;
  elsif p_awalan = 'TKT' then
    select coalesce(max((regexp_match(nomor_tiket, '^TKT-([0-9]+)$'))[1]::integer), 0) + 1
      into n from public.apsi_laporan;
  elsif p_awalan = 'NTF' then
    select coalesce(max((regexp_match(id, '^NTF-([0-9]+)$'))[1]::integer), 0) + 1
      into n from public.apsi_notifikasi;
  else
    raise exception 'Awalan id APSI tidak dikenal';
  end if;
  return p_awalan || '-' || lpad(n::text, 4, '0');
end;
$$;

create or replace function public.apsi_validasi_daftar(
  p_nama text,
  p_kontak text,
  p_email text,
  p_password text,
  p_token text,
  p_wa text
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  kolom jsonb := '{}'::jsonb;
  kontak text := btrim(coalesce(p_kontak, ''));
  email text := btrim(coalesce(p_email, ''));
  token text := btrim(coalesce(p_token, ''));
  wa text := btrim(coalesce(p_wa, ''));
  pola_nomor text := '^\+?[0-9]{8,15}$';
  pola_email text := '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$';
begin
  if btrim(coalesce(p_nama, '')) = '' then
    kolom := kolom || jsonb_build_object('namaToko', 'Nama toko wajib diisi.');
  end if;
  if kontak = '' then
    kolom := kolom || jsonb_build_object('kontak', 'Kontak wajib diisi.');
  elsif kontak !~ pola_nomor then
    kolom := kolom || jsonb_build_object('kontak', 'Kontak hanya boleh angka (8-15 digit) dan boleh diawali +.');
  end if;
  if email = '' then
    kolom := kolom || jsonb_build_object('email', 'Email wajib diisi.');
  elsif email !~ pola_email then
    kolom := kolom || jsonb_build_object('email', 'Format email belum benar.');
  end if;
  if coalesce(p_password, '') = '' then
    kolom := kolom || jsonb_build_object('password', 'Password wajib diisi.');
  elsif char_length(p_password) < 8 then
    kolom := kolom || jsonb_build_object('password', 'Password minimal 8 karakter.');
  elsif char_length(p_password) > 1000 then
    kolom := kolom || jsonb_build_object('password', 'Password maksimal 1000 karakter.');
  end if;
  if token = '' and wa = '' then
    kolom := kolom || jsonb_build_object(
      'botTokenTelegram', 'Isi bot token Telegram atau nomor WhatsApp.',
      'nomorWhatsApp', 'Isi bot token Telegram atau nomor WhatsApp.'
    );
  elsif wa <> '' and wa !~ pola_nomor then
    kolom := kolom || jsonb_build_object('nomorWhatsApp', 'Nomor WhatsApp hanya boleh angka (8-15 digit) dan boleh diawali +.');
  end if;
  return kolom;
end;
$$;

create or replace function public.apsi_json_admin(p public.apsi_admin)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'nama', p.nama,
    'email', p.email,
    'dibuatPada', public.apsi_waktu(p.dibuat_pada)
  );
$$;

create or replace function public.apsi_json_pendaftaran(p public.apsi_pendaftaran)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'namaToko', p.nama_toko,
    'kontak', p.kontak,
    'email', p.email,
    'botTokenTelegram', p.bot_token_telegram,
    'nomorWhatsApp', p.nomor_whatsapp,
    'status', p.status,
    'alasanPenolakan', p.alasan_penolakan,
    'dibuatPada', public.apsi_waktu(p.dibuat_pada),
    'diperbaruiPada', public.apsi_waktu(p.diperbarui_pada)
  );
$$;

create or replace function public.apsi_json_pelanggan(p public.apsi_pelanggan)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'idPendaftaran', p.id_pendaftaran,
    'namaToko', p.nama_toko,
    'kontak', p.kontak,
    'email', p.email,
    'botTokenTelegram', p.bot_token_telegram,
    'nomorWhatsApp', p.nomor_whatsapp,
    'aktifSejak', public.apsi_waktu(p.aktif_sejak)
  );
$$;

create or replace function public.apsi_json_laporan(p public.apsi_laporan)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'nomorTiket', p.nomor_tiket,
    'idPelanggan', p.id_pelanggan,
    'namaToko', p.nama_toko,
    'kategori', p.kategori,
    'deskripsi', p.deskripsi,
    'bukti', p.bukti,
    'buktiData', p.bukti_data,
    'status', p.status,
    'catatan', p.catatan,
    'dibuatPada', public.apsi_waktu(p.dibuat_pada),
    'diperbaruiPada', public.apsi_waktu(p.diperbarui_pada)
  );
$$;

create or replace function public.apsi_json_notifikasi(p public.apsi_notifikasi)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'idPendaftaran', p.id_pendaftaran,
    'tujuan', p.tujuan,
    'namaToko', p.nama_toko,
    'judul', p.judul,
    'isi', p.isi,
    'waktu', public.apsi_waktu(p.waktu)
  );
$$;

create or replace function public.apsi_baca_sesi(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'peran', s.peran,
    'idAdmin', s.id_admin,
    'idPelanggan', s.id_pelanggan
  )
  from public.apsi_sesi s
  where s.token = coalesce(p_token, '')
    and s.kedaluwarsa > now()
  limit 1;
$$;

create or replace function public.apsi_catat_notifikasi(
  p_id_pendaftaran text,
  p_tujuan text,
  p_nama_toko text,
  p_judul text,
  p_isi text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into public.apsi_notifikasi (id, id_pendaftaran, tujuan, nama_toko, judul, isi, waktu)
  values (
    public.apsi_id_berikut('NTF'),
    p_id_pendaftaran,
    p_tujuan,
    p_nama_toko,
    p_judul,
    p_isi,
    now()
  );
end;
$$;

create or replace function public.apsi_seed_admin()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  -- Akun contoh yang sama dengan ADMIN_DEMO di lib/demo.ts. Hash bcrypt, bukan teks password.
  if exists (select 1 from public.apsi_admin where lower(email) = 'admin@fusionify.test') then
    return;
  end if;
  insert into public.apsi_admin (id, nama, email, hash_password, dibuat_pada)
  values (
    'ADM-0001',
    'Owner Fusionify',
    'admin@fusionify.test',
    public.apsi_hash_sandi('admin123'),
    now()
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC yang boleh dipanggil browser
-- ---------------------------------------------------------------------------

create or replace function public.apsi_daftar(
  p_nama_toko text,
  p_kontak text,
  p_email text,
  p_password text,
  p_bot_token text,
  p_nomor_wa text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kolom jsonb;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_baru public.apsi_pendaftaran;
begin
  v_kolom := public.apsi_validasi_daftar(p_nama_toko, p_kontak, p_email, p_password, p_bot_token, p_nomor_wa);
  if v_kolom <> '{}'::jsonb then
    return jsonb_build_object('ok', false, 'pesan', 'Pendaftaran gagal, data belum lengkap', 'kolom', v_kolom);
  end if;

  perform public.apsi_kunci();
  if exists (select 1 from public.apsi_pelanggan where lower(email) = v_email)
     or exists (
       select 1 from public.apsi_pendaftaran
       where lower(email) = v_email and status <> 'Ditolak'
     ) then
    return jsonb_build_object(
      'ok', false,
      'pesan', 'Pendaftaran gagal, data belum lengkap',
      'kolom', jsonb_build_object('email', 'Email ini sudah dipakai pendaftaran lain.')
    );
  end if;

  insert into public.apsi_pendaftaran (
    id, nama_toko, kontak, email, hash_password, bot_token_telegram, nomor_whatsapp,
    status, dibuat_pada, diperbarui_pada
  ) values (
    public.apsi_id_berikut('REG'),
    btrim(p_nama_toko),
    btrim(p_kontak),
    v_email,
    public.apsi_hash_sandi(p_password),
    btrim(coalesce(p_bot_token, '')),
    btrim(coalesce(p_nomor_wa, '')),
    'Menunggu Verifikasi',
    now(),
    now()
  )
  returning * into v_baru;

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Pendaftaran berhasil dikirim dan menunggu verifikasi Owner/Admin.',
    'data', public.apsi_json_pendaftaran(v_baru)
  );
end;
$$;

create or replace function public.apsi_login_pelanggan(p_email text, p_password text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_akun public.apsi_pelanggan;
  v_token text;
begin
  if v_email = '' or coalesce(p_password, '') = '' or char_length(coalesce(p_password, '')) > 1000 then
    return jsonb_build_object('ok', false, 'pesan', 'Email atau password salah');
  end if;

  select * into v_akun from public.apsi_pelanggan where lower(email) = v_email;
  if not found or not public.apsi_cocok_sandi(p_password, v_akun.hash_password) then
    return jsonb_build_object('ok', false, 'pesan', 'Email atau password salah');
  end if;

  delete from public.apsi_sesi where kedaluwarsa <= now();
  v_token := public.apsi_token_baru();
  insert into public.apsi_sesi (token, peran, id_pelanggan, dibuat_pada, kedaluwarsa)
  values (v_token, 'pelanggan', v_akun.id, now(), now() + interval '14 days');

  return jsonb_build_object(
    'ok', true,
    'pesan', '',
    'token', v_token,
    'data', public.apsi_json_pelanggan(v_akun)
  );
end;
$$;

create or replace function public.apsi_login_admin(p_email text, p_password text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_akun public.apsi_admin;
  v_token text;
begin
  if v_email = '' or coalesce(p_password, '') = '' or char_length(coalesce(p_password, '')) > 1000 then
    return jsonb_build_object('ok', false, 'pesan', 'Email atau password salah');
  end if;

  select * into v_akun from public.apsi_admin where lower(email) = v_email;
  if not found or not public.apsi_cocok_sandi(p_password, v_akun.hash_password) then
    return jsonb_build_object('ok', false, 'pesan', 'Email atau password salah');
  end if;

  delete from public.apsi_sesi where kedaluwarsa <= now();
  v_token := public.apsi_token_baru();
  insert into public.apsi_sesi (token, peran, id_admin, dibuat_pada, kedaluwarsa)
  values (v_token, 'admin', v_akun.id, now(), now() + interval '14 days');

  return jsonb_build_object(
    'ok', true,
    'pesan', '',
    'token', v_token,
    'data', public.apsi_json_admin(v_akun)
  );
end;
$$;

create or replace function public.apsi_keluar(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if coalesce(p_token, '') <> '' then
    delete from public.apsi_sesi where token = p_token;
  end if;
  return jsonb_build_object('ok', true, 'pesan', '');
end;
$$;

create or replace function public.apsi_muat(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
  v_admin public.apsi_admin;
  v_pelanggan public.apsi_pelanggan;
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;

  if v_sesi->>'peran' = 'admin' then
    select * into v_admin from public.apsi_admin where id = v_sesi->>'idAdmin';
    if not found then
      return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
    end if;
    return jsonb_build_object(
      'ok', true,
      'peran', 'admin',
      'admin', public.apsi_json_admin(v_admin),
      'pelangganAktif', null,
      'pendaftaran', coalesce((
        select jsonb_agg(public.apsi_json_pendaftaran(p) order by p.dibuat_pada, p.id)
        from public.apsi_pendaftaran p
      ), '[]'::jsonb),
      'pelanggan', coalesce((
        select jsonb_agg(public.apsi_json_pelanggan(p) order by p.aktif_sejak, p.id)
        from public.apsi_pelanggan p
      ), '[]'::jsonb),
      'laporan', coalesce((
        select jsonb_agg(public.apsi_json_laporan(l) order by l.dibuat_pada, l.nomor_tiket)
        from public.apsi_laporan l
      ), '[]'::jsonb),
      'notifikasi', coalesce((
        select jsonb_agg(public.apsi_json_notifikasi(n) order by n.waktu desc, n.id desc)
        from public.apsi_notifikasi n
      ), '[]'::jsonb)
    );
  end if;

  if v_sesi->>'peran' = 'pelanggan' then
    select * into v_pelanggan from public.apsi_pelanggan where id = v_sesi->>'idPelanggan';
    if not found then
      return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
    end if;
    return jsonb_build_object(
      'ok', true,
      'peran', 'pelanggan',
      'admin', null,
      'pelangganAktif', public.apsi_json_pelanggan(v_pelanggan),
      'pendaftaran', '[]'::jsonb,
      'pelanggan', '[]'::jsonb,
      'laporan', coalesce((
        select jsonb_agg(public.apsi_json_laporan(l) order by l.dibuat_pada, l.nomor_tiket)
        from public.apsi_laporan l
        where l.id_pelanggan = v_pelanggan.id
      ), '[]'::jsonb),
      'notifikasi', coalesce((
        select jsonb_agg(public.apsi_json_notifikasi(n) order by n.waktu desc, n.id desc)
        from public.apsi_notifikasi n
        where n.id_pendaftaran = v_pelanggan.id_pendaftaran
      ), '[]'::jsonb)
    );
  end if;

  return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
end;
$$;

create or replace function public.apsi_setujui(p_token text, p_id text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
  v_daftar public.apsi_pendaftaran;
  v_pelanggan public.apsi_pelanggan;
  v_waktu timestamptz := now();
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;
  if v_sesi->>'peran' <> 'admin' then
    return jsonb_build_object('ok', false, 'pesan', 'Anda tidak berhak melakukan tindakan ini.');
  end if;

  perform public.apsi_kunci();
  select * into v_daftar from public.apsi_pendaftaran where id = p_id for update;
  if not found or v_daftar.status <> 'Menunggu Verifikasi' then
    return jsonb_build_object('ok', false, 'pesan', 'Data pendaftaran tidak ditemukan atau sudah diverifikasi.');
  end if;

  update public.apsi_pendaftaran
    set status = 'Terverifikasi', diperbarui_pada = v_waktu
    where id = p_id
    returning * into v_daftar;

  insert into public.apsi_pelanggan (
    id, id_pendaftaran, nama_toko, kontak, email, hash_password,
    bot_token_telegram, nomor_whatsapp, aktif_sejak
  ) values (
    public.apsi_id_berikut('PLG'),
    v_daftar.id,
    v_daftar.nama_toko,
    v_daftar.kontak,
    v_daftar.email,
    v_daftar.hash_password,
    v_daftar.bot_token_telegram,
    v_daftar.nomor_whatsapp,
    v_waktu
  )
  returning * into v_pelanggan;

  perform public.apsi_catat_notifikasi(
    v_daftar.id,
    v_daftar.kontak,
    v_daftar.nama_toko,
    'Verifikasi pendaftaran berhasil',
    'Pendaftaran Anda telah terverifikasi. Akun pelanggan Anda sudah aktif dan bisa dipakai masuk dengan email dan password yang didaftarkan.'
  );

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Pendaftaran terverifikasi dan pelanggan aktif tersimpan di D2.',
    'data', public.apsi_json_pelanggan(v_pelanggan)
  );
end;
$$;

create or replace function public.apsi_tolak(p_token text, p_id text, p_alasan text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
  v_daftar public.apsi_pendaftaran;
  v_alasan text := btrim(coalesce(p_alasan, ''));
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;
  if v_sesi->>'peran' <> 'admin' then
    return jsonb_build_object('ok', false, 'pesan', 'Anda tidak berhak melakukan tindakan ini.');
  end if;
  if v_alasan = '' then
    return jsonb_build_object(
      'ok', false,
      'pesan', 'Alasan penolakan wajib diisi.',
      'kolom', jsonb_build_object('alasan', 'Wajib diisi.')
    );
  end if;

  perform public.apsi_kunci();
  select * into v_daftar from public.apsi_pendaftaran where id = p_id for update;
  if not found or v_daftar.status <> 'Menunggu Verifikasi' then
    return jsonb_build_object('ok', false, 'pesan', 'Data pendaftaran tidak ditemukan atau sudah diverifikasi.');
  end if;

  update public.apsi_pendaftaran
    set status = 'Ditolak', alasan_penolakan = v_alasan, diperbarui_pada = now()
    where id = p_id
    returning * into v_daftar;

  perform public.apsi_catat_notifikasi(
    v_daftar.id,
    v_daftar.kontak,
    v_daftar.nama_toko,
    'Pendaftaran ditolak',
    'Pendaftaran Anda ditolak. Alasan: ' || v_alasan || '. Silakan perbaiki data dan ajukan ulang.'
  );

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Pendaftaran ditolak. Info penolakan beserta alasan dikirim ke pelanggan.',
    'data', public.apsi_json_pendaftaran(v_daftar)
  );
end;
$$;

create or replace function public.apsi_kirim_laporan(
  p_token text,
  p_kategori text,
  p_deskripsi text,
  p_bukti text,
  p_bukti_data text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
  v_pelanggan public.apsi_pelanggan;
  v_laporan public.apsi_laporan;
  v_kolom jsonb := '{}'::jsonb;
  v_deskripsi text := btrim(coalesce(p_deskripsi, ''));
  v_bukti text := btrim(coalesce(p_bukti, ''));
  v_data text := nullif(p_bukti_data, '');
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;
  if v_sesi->>'peran' <> 'pelanggan' then
    return jsonb_build_object('ok', false, 'pesan', 'Akun pelanggan tidak ditemukan.');
  end if;

  select * into v_pelanggan from public.apsi_pelanggan where id = v_sesi->>'idPelanggan';
  if not found then
    return jsonb_build_object('ok', false, 'pesan', 'Akun pelanggan tidak ditemukan.');
  end if;

  if p_kategori not in ('Payment gateway', 'Produk terkirim ganda', 'Lainnya') then
    v_kolom := v_kolom || jsonb_build_object('kategori', 'Pilih kategori masalah.');
  end if;
  if v_deskripsi = '' then
    v_kolom := v_kolom || jsonb_build_object('deskripsi', 'Deskripsi kronologi wajib diisi.');
  end if;
  if v_kolom <> '{}'::jsonb then
    return jsonb_build_object('ok', false, 'pesan', 'Info laporan belum lengkap', 'kolom', v_kolom);
  end if;
  if v_data is not null and char_length(v_data) > 2000000 then
    return jsonb_build_object(
      'ok', false,
      'pesan', 'Laporan gagal dikirim karena penyimpanan browser penuh. Coba lampirkan gambar yang lebih kecil, atau kirim tanpa bukti.'
    );
  end if;

  perform public.apsi_kunci();
  insert into public.apsi_laporan (
    nomor_tiket, id_pelanggan, nama_toko, kategori, deskripsi, bukti, bukti_data,
    status, dibuat_pada, diperbarui_pada
  ) values (
    public.apsi_id_berikut('TKT'),
    v_pelanggan.id,
    v_pelanggan.nama_toko,
    p_kategori,
    v_deskripsi,
    nullif(left(v_bukti, 300), ''),
    v_data,
    'Menunggu',
    now(),
    now()
  )
  returning * into v_laporan;

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Laporan berhasil dikirim. Nomor tiket: ' || v_laporan.nomor_tiket,
    'data', public.apsi_json_laporan(v_laporan)
  );
end;
$$;

create or replace function public.apsi_perbarui_status(
  p_token text,
  p_nomor_tiket text,
  p_status text,
  p_catatan text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
  v_laporan public.apsi_laporan;
  v_catatan text := btrim(coalesce(p_catatan, ''));
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;
  if v_sesi->>'peran' <> 'admin' then
    return jsonb_build_object('ok', false, 'pesan', 'Anda tidak berhak melakukan tindakan ini.');
  end if;
  if p_status not in ('Menunggu', 'Diproses', 'Selesai') then
    return jsonb_build_object('ok', false, 'pesan', 'Status tidak valid.');
  end if;

  perform public.apsi_kunci();
  update public.apsi_laporan
    set status = p_status,
        catatan = nullif(v_catatan, ''),
        diperbarui_pada = now()
    where nomor_tiket = p_nomor_tiket
    returning * into v_laporan;

  if not found then
    return jsonb_build_object('ok', false, 'pesan', 'Tiket laporan tidak ditemukan.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Status tiket ' || v_laporan.nomor_tiket || ' berhasil diperbarui menjadi "' || v_laporan.status || '".',
    'data', public.apsi_json_laporan(v_laporan)
  );
end;
$$;

create or replace function public.apsi_kosongkan(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_sesi jsonb := public.apsi_baca_sesi(p_token);
begin
  if v_sesi is null then
    return jsonb_build_object('ok', false, 'pesan', 'Sesi tidak berlaku.', 'kode', 'sesi');
  end if;
  if v_sesi->>'peran' <> 'admin' then
    return jsonb_build_object('ok', false, 'pesan', 'Anda tidak berhak melakukan tindakan ini.');
  end if;

  perform public.apsi_kunci();
  delete from public.apsi_sesi;
  delete from public.apsi_notifikasi;
  delete from public.apsi_laporan;
  delete from public.apsi_pelanggan;
  delete from public.apsi_pendaftaran;
  delete from public.apsi_admin;
  perform public.apsi_seed_admin();

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Semua data sudah dikosongkan. Akun admin contoh dibuat ulang.'
  );
end;
$$;

select public.apsi_seed_admin();

-- Cabut EXECUTE bawaan, lalu izinkan hanya RPC aplikasi untuk kunci publishable (peran anon).
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as tanda
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and left(p.proname, 5) = 'apsi_'
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', r.tanda);
  end loop;
end $$;

grant execute on function public.apsi_daftar(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.apsi_login_pelanggan(text, text) to anon, authenticated;
grant execute on function public.apsi_login_admin(text, text) to anon, authenticated;
grant execute on function public.apsi_keluar(text) to anon, authenticated;
grant execute on function public.apsi_muat(text) to anon, authenticated;
grant execute on function public.apsi_setujui(text, text) to anon, authenticated;
grant execute on function public.apsi_tolak(text, text, text) to anon, authenticated;
grant execute on function public.apsi_kirim_laporan(text, text, text, text, text) to anon, authenticated;
grant execute on function public.apsi_perbarui_status(text, text, text, text) to anon, authenticated;
grant execute on function public.apsi_kosongkan(text) to anon, authenticated;

notify pgrst, 'reload schema';
