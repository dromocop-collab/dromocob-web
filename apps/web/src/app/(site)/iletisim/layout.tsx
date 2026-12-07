import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Web Tasarım Projesi ve İletişim",
  description:
    "Web tasarım, e-ticaret, kurumsal site ve dijital ürün projeniz için Dromocob ile iletişime geçin. Ücretsiz ön görüşme ve size özel proje yol haritası.",
  keywords: [
    "web tasarım iletişim",
    "web sitesi teklif al",
    "Cihat Erdem iletişim",
    "Cihat Erdem Studio",
    "e ticaret sitesi yaptırma",
    "Dromocob iletişim",
  ],
  alternates: {
    canonical: "https://cihaterdem.com/iletisim",
  },
  openGraph: {
    title: "Web Projenizi Dromocob ile Başlatın",
    description:
      "Fikrinizi paylaşın; strateji, tasarım ve teknoloji ekibimiz size özel yol haritası hazırlasın.",
    url: "https://cihaterdem.com/iletisim",
    type: "website",
  },
};

export default function IletisimLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
