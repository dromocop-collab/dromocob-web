// SSS sayfası ve FAQPage JSON-LD aynı listeden beslenir; biri değişince diğeri de değişir.

export type FaqItem = { q: string; a: string };
export type FaqSection = { title: string; icon: string; items: FaqItem[] };

export const studioFaq: FaqSection[] = [
  {
    title: "Fiyat ve teklif",
    icon: "💬",
    items: [
      {
        q: "Web sitesi fiyatı ne kadar?",
        a: "Fiyat; sayfa sayısına, yönetim paneli ihtiyacına, online ödeme, rezervasyon veya çoklu dil gibi özelliklere göre değişir. Hazır bir fiyat listesi yerine ihtiyacınızı dinleyip size özel, kalem kalem teklif hazırlıyoruz.",
      },
      {
        q: "Teklif almak ücretli mi, beni bağlar mı?",
        a: "Hayır. Teklif ve ilk görüşme ücretsizdir, hiçbir yükümlülük doğurmaz. Formu doldurmanız, WhatsApp'tan yazmanız ya da 0530 478 82 98'i aramanız yeterli.",
      },
      {
        q: "Beğendiğim tasarımı olduğu gibi alabilir miyim?",
        a: "Sitedeki tasarımlar başlangıç noktasıdır. Seçtiğiniz tasarım logonuza, renklerinize, içeriğinize ve iş akışınıza göre uyarlanır; isterseniz sıfırdan özgün tasarım da yapılır.",
      },
    ],
  },
  {
    title: "Süreç ve teslim",
    icon: "🗓️",
    items: [
      {
        q: "Web sitesi ne kadar sürede hazır olur?",
        a: "Kapsama göre değişmekle birlikte çoğu proje 7–21 gün içinde yayına alınır. E-ticaret, rezervasyon veya özel yazılım gerektiren projelerde süre teklifle birlikte netleştirilir.",
      },
      {
        q: "Süreç nasıl ilerliyor?",
        a: "Önce kısa bir görüşmeyle ihtiyacınızı anlıyoruz, ardından teklif ve takvim çıkarıyoruz. Tasarımı onayınıza sunuyor, geliştirmeyi tamamlayıp birlikte kontrol ettikten sonra yayına alıyoruz.",
      },
      {
        q: "Metin ve fotoğrafları kim hazırlıyor?",
        a: "Elinizde olanları kullanıyoruz; eksik metinleri SEO'ya uygun şekilde birlikte hazırlayabiliriz. Fotoğraf ve video çekimi gerekiyorsa teklife ayrıca ekleniyor.",
      },
      {
        q: "Neredesiniz, yüz yüze görüşebilir miyiz?",
        a: "Fethiye, Muğla merkezliyiz. Fethiye ve çevresinde yüz yüze görüşebiliyoruz; Türkiye'nin her yerine telefon, WhatsApp ve görüntülü görüşmeyle uzaktan hizmet veriyoruz.",
      },
    ],
  },
  {
    title: "Yönetim paneli ve teknik",
    icon: "🛠️",
    items: [
      {
        q: "Siteyi kendim güncelleyebilir miyim?",
        a: "Evet. Sitelerimiz yönetim paneliyle teslim edilir; ürün, hizmet, fiyat, fotoğraf, kampanya ve sayfa içeriklerini kod bilmeden güncelleyebilirsiniz.",
      },
      {
        q: "Site telefonda düzgün görünür mü?",
        a: "Tüm siteler önce telefon düşünülerek tasarlanır; telefon, tablet ve bilgisayarda aynı kalitede çalışır.",
      },
      {
        q: "Online ödeme, rezervasyon veya randevu eklenebilir mi?",
        a: "Evet. Kartla ödeme, havale, online rezervasyon, randevu takvimi, WhatsApp sipariş ve masadan QR sipariş gibi akışlar projeye göre eklenir.",
      },
      {
        q: "iOS ve Android uygulama da yapıyor musunuz?",
        a: "Evet. Web sitenizle aynı panele bağlı iOS ve Android uygulamalar geliştiriyor, App Store ve Google Play yayın sürecini de yürütüyoruz.",
      },
    ],
  },
  {
    title: "SEO ve yayın sonrası",
    icon: "📈",
    items: [
      {
        q: "Sitem Google'da çıkar mı?",
        a: "Teknik SEO (hız, site haritası, yapısal veri, doğru başlık ve açıklamalar) her sitede standarttır. Google Search Console kurulumunu yapıyor, yerel aramalarda görünmeniz için Google İşletme Profili konusunda da yardımcı oluyoruz.",
      },
      {
        q: "Yayından sonra destek veriyor musunuz?",
        a: "Evet. Yayın sonrası güncelleme, yedekleme ve teknik destek ihtiyacınızı teklif aşamasında konuşup size uygun bir bakım planı belirliyoruz.",
      },
      {
        q: "Mevcut sitemi yenileyebilir misiniz?",
        a: "Evet. Eski sitenizdeki içerik ve Google sıralamasını kaybetmemek için adres yönlendirmelerini yapıp yeni siteye güvenli şekilde geçiş sağlıyoruz.",
      },
    ],
  },
];

export const studioFaqItems: FaqItem[] = studioFaq.flatMap((section) => section.items);
