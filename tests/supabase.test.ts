import { describe, expect, it } from "vitest";
import { KUNCI_PUBLIK, URL_SUPABASE } from "@/lib/supabase";

describe("konfigurasi Supabase", () => {
  it("punya URL dan kunci publishable cadangan supaya build GitHub Pages tetap jalan", () => {
    expect(URL_SUPABASE).toBe("https://bwtdvqmwgvzhquqnigkd.supabase.co");
    expect(KUNCI_PUBLIK.startsWith("sb_publishable_")).toBe(true);
  });
});
