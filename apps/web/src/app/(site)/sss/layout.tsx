import type { Metadata } from "next";
import { studioFaqItems } from "@/data/studioFaq";

export const metadata: Metadata = {
  title: "Sıkça Sorulan Sorular: Web Sitesi Yaptırma",
  description:
    "Web sitesi fiyatı, teslim süresi, yönetim paneli, SEO ve yayın sonrası destek hakkında sıkça sorulan sorular. Fethiye merkezli, Türkiye geneli hizmet.",
  keywords: [
    "web sitesi yaptırma",
    "web sitesi fiyatları",
    "web sitesi kaç günde yapılır",
    "yönetim panelli web sitesi",
    "Fethiye web tasarım",
  ],
  alternates: {
    canonical: "https://cihaterdem.com/sss",
  },
  openGraph: {
    title: "Web Sitesi Yaptırma: Sıkça Sorulan Sorular",
    description: "Fiyat, süre, panel, SEO ve destek hakkında kısa cevaplar.",
    url: "https://cihaterdem.com/sss",
    type: "website",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: studioFaqItems.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default function SssLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      {children}
    </>
  );
}
