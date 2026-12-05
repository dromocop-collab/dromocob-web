import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Allow: / tüm sayfaları açık tutar.
        // Sadece erişilmemesi gereken yolları disallow ile belirtiyoruz.
        allow: "/",
        // Eski e-ticaret adresleri next.config'te yönlendiriliyor; burada yalnız teknik yollar kapalı.
        disallow: ["/api/", "/admin"],
      },
    ],
    sitemap: [
      "https://cihaterdem.com/sitemap.xml",
    ],
    host: "https://cihaterdem.com",
  };
}
