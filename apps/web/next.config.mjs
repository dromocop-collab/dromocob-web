/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },

  async headers() {
    return [
      // Müşteri demoları (statik, public/<ad>/): ajans sitesinin parçası değil, başka markalar adına dizine girmesin.
      ...["ruut", "arsacoffee", "noacrema", "rockbros", "tezreklam"].map((ad) => ({
        source: `/${ad}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      // Matara saha defteri (şifreli iç uygulama): dizine girmez. Sayfa kabuğu veri içermez, veriler oturumlu API'den gelir.
      {
        source: "/matara/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  // Kuyumcu/e-ticaret şablonundan kalan sayfalar: ajans sitesinde karşılığı yok, kalıcı yönlendirilir.
  async redirects() {
    const toHome = [
      "/shop", "/search", "/products/:path*", "/cart", "/checkout", "/checkout/:path*", "/pay/:path*",
      "/hesabim", "/account/:path*", "/login", "/register", "/forgot", "/reset-password", "/verify-email",
      "/rates", "/olcu-rehberi", "/hediye-danismanligi", "/sertifika-guvence", "/randevu-magaza-deneyimi", "/kargo-teslimat",
    ];
    const toTerms = ["/mesafeli-satis-sozlesmesi", "/on-bilgilendirme-formu", "/iade-ve-iptal-kosullari"];
    return [
      ...toHome.map((source) => ({ source, destination: "/", permanent: true })),
      ...toTerms.map((source) => ({ source, destination: "/kullanim-kosullari", permanent: true })),
      // Site artık Yankare Medya panelinden yönetiliyor (Talepler, Destek, Siteler).
      { source: "/admin", destination: "https://yankaremedya.com.tr/admin", permanent: false },
      { source: "/admin/:path*", destination: "https://yankaremedya.com.tr/admin", permanent: false },
    ];
  },

  // ✅ Firebase Studio build env → client bundle
  env: {
    NEXT_PUBLIC_FIREBASE_WEBAPP_CONFIG: process.env.FIREBASE_WEBAPP_CONFIG || "",
  },
};

export default nextConfig;
