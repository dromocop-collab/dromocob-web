import type { Metadata, Viewport } from "next";
import MataraApp from "@/components/matara/MataraApp";

// Matara Wine Cellar saha defteri: şifreli, site yönetiminden bağımsız. Arama motorlarına kapalı.
export const metadata: Metadata = {
  title: { absolute: "Matara · Saha defteri" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
  appleWebApp: { capable: true, title: "Matara", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#5a1a2b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function Page() {
  return <MataraApp />;
}
