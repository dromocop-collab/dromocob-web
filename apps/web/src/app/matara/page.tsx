import type { Metadata, Viewport } from "next";
import { BakimKapisi } from "@/components/matara/bakim";
import MataraApp from "@/components/matara/MataraApp";

// Matara Wine Cellar saha defteri: şifreli, site yönetiminden bağımsız. Arama motorlarına kapalı.
export const metadata: Metadata = {
  title: { absolute: "Matara · Saha defteri" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
  // Ana ekrana ekleme: sitenin genel manifesti (cihaterdem.com, start_url "/") yerine Matara'nın kendi manifesti ve ikonu.
  manifest: "/matara/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/matara/favicon-64.png", type: "image/png", sizes: "64x64" },
      { url: "/matara/ikon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/matara/favicon-64.png",
    apple: [{ url: "/matara/ikon-180.png", type: "image/png", sizes: "180x180" }],
  },
  applicationName: "Matara",
  appleWebApp: { capable: true, title: "Matara", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

// Kabuk her açılışta sunucudan taze gelsin: önbellekteki (stale-while-revalidate) eski kabuk,
// ana ekran uygulamasında eski ve hatalı JS'in yıllarca çalışmaya devam etmesine yol açıyordu.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#5a1a2b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function Page() {
  return <BakimKapisi><MataraApp /></BakimKapisi>;
}
