import type { Metadata } from "next";
import { ReactNode } from "react";
import "./globals.css";
import { PenyediaSistem } from "@/lib/useSistem";
import { Kerangka } from "@/components/Kerangka";
import segel from "@/aset/mark-128.webp";

export const metadata: Metadata = {
  title: "Sistem Pendaftaran & Penanganan Kendala Fusionify",
  description: "Sistem Pendaftaran dan Penanganan Kendala Pelanggan PT Fusionify Digital Store, APSI Kelompok 8",
  icons: { icon: segel.src },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Pasang pilihan mode (terang/gelap) sebelum halaman tampil supaya tidak berkedip. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("tema");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;}catch(e){}`,
          }}
        />
      </head>
      <body>
        <PenyediaSistem>
          <Kerangka>{children}</Kerangka>
        </PenyediaSistem>
      </body>
    </html>
  );
}
