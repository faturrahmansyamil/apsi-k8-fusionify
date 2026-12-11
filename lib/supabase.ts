// Klien Supabase untuk browser (ekspor statis GitHub Pages).
// Kunci publishable memang untuk kode yang terlihat publik. Jangan menaruh secret key di sini.
// Nilai cadangan membuat build GitHub Pages tetap jalan tanpa secret baru di Actions.

import { createClient, SupabaseClient } from "@supabase/supabase-js";

export const URL_SUPABASE =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bwtdvqmwgvzhquqnigkd.supabase.co";

export const KUNCI_PUBLIK =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_4AZyV-3EbT_jd2k2m9IYVw_ZLwop5Kj";

let klien: SupabaseClient | null = null;

export function klienSupabase(): SupabaseClient {
  if (!klien) {
    klien = createClient(URL_SUPABASE, KUNCI_PUBLIK, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return klien;
}

export async function rpc(nama: string, args: Record<string, unknown> = {}) {
  return klienSupabase().rpc(nama, args);
}
