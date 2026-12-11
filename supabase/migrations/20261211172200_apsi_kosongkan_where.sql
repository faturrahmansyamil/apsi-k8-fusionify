-- Perbaikan apsi_kosongkan untuk pg_safeupdate (bawaan Supabase).
-- DELETE/UPDATE tanpa WHERE ditolak dengan SQLSTATE 21000.
-- Audit migration sebelumnya: hanya enam DELETE di fungsi ini yang tidak punya WHERE.
-- DELETE/UPDATE lain (login, keluar, setujui, tolak, perbarui status) sudah bersyarat.
-- Berkas yang sudah dijalankan tidak diubah. Cukup jalankan berkas ini.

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
  -- where true memenuhi pg_safeupdate tanpa mengubah arti: hapus semua baris apsi_.
  delete from public.apsi_sesi where true;
  delete from public.apsi_notifikasi where true;
  delete from public.apsi_laporan where true;
  delete from public.apsi_pelanggan where true;
  delete from public.apsi_pendaftaran where true;
  delete from public.apsi_admin where true;
  perform public.apsi_seed_admin();

  return jsonb_build_object(
    'ok', true,
    'pesan', 'Semua data sudah dikosongkan. Akun admin contoh dibuat ulang.'
  );
end;
$$;

grant execute on function public.apsi_kosongkan(text) to anon, authenticated;
