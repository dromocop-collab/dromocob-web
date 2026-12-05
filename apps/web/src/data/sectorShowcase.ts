// "Sektörünüzde ne kurduk" vitrini: yayındaki gerçek işler.
// İçerik kuralı (Yankare lib/home-showcase.ts ile aynı): yalnızca sitede gerçekten bulunan özellikler ve
// doğrulanabilir yayın bilgileri; ciro/trafik rakamı ve müşteri sözü yazılmaz.
// Görseller canlı sitelerin telefon görünümü (public/vitrin). "Önce" görseli yalnızca eski site gerçekten
// görülebiliyorsa konur; arşivde bozuk görünen eski siteler (stilleri yüklenmeyen) kullanılmaz.

export type ShowcaseSector = "kafe" | "bisiklet" | "ikinci-el" | "otomotiv" | "randevu" | "nakliye";

export const SHOWCASE_SECTORS: { id: ShowcaseSector; label: string }[] = [
  { id: "kafe", label: "Kafe & Restoran" },
  { id: "bisiklet", label: "Bisiklet" },
  { id: "ikinci-el", label: "İkinci El" },
  { id: "otomotiv", label: "Oto Servis & Otomotiv" },
  { id: "randevu", label: "Randevu" },
  { id: "nakliye", label: "Nakliye" },
];

export type ShowcaseProject = {
  id: string;
  name: string;
  sector: ShowcaseSector;
  place: string;
  kind: string;
  url: string;
  urlLabel: string;
  accent: string;
  shot: string;
  /** Eski halin telefon görünümü (varsa). */
  before?: { shot: string; label: string };
  /** Bizden önceki durum. */
  need: string;
  /** Ne kurduk, tek cümle. */
  built: string;
  features: string[];
  /** İşletmenin panelden kendisinin yönettikleri. */
  manage: string[];
  /** Kendi ürünümüz (müşteri işi değil). */
  ownProduct?: boolean;
};

export const SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: "noa", name: "NOA Crema", sector: "kafe", place: "Fethiye · Akarca", kind: "Kafe sitesi ve sipariş sistemi",
    url: "https://noacrema.com.tr", urlLabel: "noacrema.com.tr", accent: "#d8a23a", shot: "/vitrin/noa.webp",
    before: { shot: "/vitrin/noa-once.webp", label: "Hazır QR menü" },
    need: "Kafenin internetteki tek yüzü hazır bir QR menü sayfasıydı; sipariş, rezervasyon ve müdavim kartı yoktu.",
    built: "Menüden masadan siparişe, rezervasyondan dijital damga kartına kadar kafenin günlük işini yürüten site ve personel paneli.",
    features: ["Masadan sipariş ve sepet", "Tek dokunuşla garson çağırma", "Online rezervasyon", "Dijital damga (sadakat) kartı", "Canlı gün batımı saati"],
    manage: ["Menü, fiyat ve fotoğraflar", "Gelen siparişler", "Rezervasyonlar", "Müşteri yorumları"],
  },
  {
    id: "jacks", name: "The Jacks Coffee", sector: "kafe", place: "Kahve zinciri", kind: "Site + iOS sadakat uygulaması",
    url: "https://thejackscoffeelounge.com", urlLabel: "thejackscoffeelounge.com", accent: "#c98a3c", shot: "/vitrin/jacks.webp",
    need: "Kâğıt sadakat kartı kötüye kullanılabiliyordu; sipariş, etkinlik ve franchise talepleri dağınıktı.",
    built: "Menü ve siparişin, QR damgalı sadakatin ve kampanyaların birleştiği web sitesi, iOS uygulaması ve yönetim paneli.",
    features: ["Menü keşfi, sepet ve sipariş takibi", "Güvenli QR kodla sadakat damgası", "Ankete katılana ödül kahve", "Etkinlikler ve franchise başvurusu", "iOS uygulaması"],
    manage: ["Ürünler ve masalar", "Etkinlik, anket ve reklamlar", "Push bildirimleri", "Giderler"],
  },
  {
    id: "tarkan", name: "Tarkan Bisiklet", sector: "bisiklet", place: "Ortaca · Fethiye", kind: "E-ticaret sitesi",
    url: "https://www.tarkanbisiklet.com.tr", urlLabel: "tarkanbisiklet.com.tr", accent: "#5cf21a", shot: "/vitrin/tarkan.webp",
    need: "Eski OpenCart sitesinde ürünler güncel kalmıyordu; doğru bedeni seçtirmek zordu, servis ve kiralama online değildi.",
    built: "İki şubenin satışını, servisini ve kiralamasını tek yerden yönettiği, kendi paneliyle çalışan e-ticaret sitesi.",
    features: ["Kartla 3D güvenli ve taksitli ödeme", "Bisiklet bulucu ve beden hesaplama", "Şube doluluğuna göre servis randevusu", "Müsaitlik takvimli bisiklet kiralama", "Harita üzerinde bisiklet rotaları"],
    manage: ["Ürün, stok ve fiyatlar", "Siparişler ve kargo", "Kampanya ve kuponlar", "Muhasebe (Paraşüt)"],
  },
  {
    id: "rockbros", name: "Rockbros Türkiye", sector: "bisiklet", place: "Karşıyaka · İzmir", kind: "Bisiklet aksesuarı e-ticaret + bayi sistemi",
    url: "https://rockbrosturkiye.com", urlLabel: "rockbrosturkiye.com", accent: "#f5a524", shot: "/vitrin/rockbros.webp",
    need: "Türkiye distribütörü hazır bir e-ticaret paketinden (Ticimax) kendi altyapısına geçmek, ışık ürünlerini etkileyici anlatmak ve bayilerine ayrı satış açmak istiyordu.",
    built: "Kendi altyapısında çalışan, ışık ürünlerini gece sürüşü sahnesinde anlatan e-ticaret sitesi ve bayi portalı.",
    features: ["Gece sürüşü sahnesinde ürün anlatımı", "Havale/EFT'de sepette otomatik indirim", "Bayilere özel portal ve fiyatlar", "Stok ve kampanya bülteni", "Mesafeli satış ve KVKK metinleri hazır"],
    manage: ["Ürün, stok ve fiyatlar", "Bayiler", "Siparişler ve havale onayı", "Gelen e-postalar (panelde)"],
  },
  {
    id: "kilic", name: "Kılıç Spot", sector: "ikinci-el", place: "Büyükçekmece · İstanbul", kind: "İkinci el satış ve alım sitesi",
    url: "https://kilicspot.com", urlLabel: "kilicspot.com", accent: "#e8412c", shot: "/vitrin/kilic.webp",
    before: { shot: "/vitrin/kilic-once.webp", label: "Eski site" },
    need: "Eski site ürün listelemekle sınırlıydı; eşya alımı, durum notu ve semt semt Google görünürlüğü için bir altyapısı yoktu.",
    built: "Her eşyayı durum notuyla satan, müşterinin eşyasını fotoğrafla teklif alarak sattığı ve semt semt Google'da çıkan site.",
    features: ["Her eşyada durum notu ve ekspertiz", "Eşyanı sat: fotoğrafla aynı gün teklif", "Aradığın eşya gelince haber veren alarm", "\"Sığar mı?\" ölçü ve oda planı", "Çevre ilçeler için yerel SEO sayfaları"],
    manage: ["Ürünler ve durum notları", "Alım talepleri ve fiyat önerisi", "Stok alarmları", "Bülten aboneleri"],
  },
  {
    id: "ugurbey", name: "Uğurbey Spot", sector: "ikinci-el", place: "Konya", kind: "İkinci el satış sitesi",
    url: "https://ugurbeyspot.com", urlLabel: "ugurbeyspot.com", accent: "#f2c230", shot: "/vitrin/ugurbey.webp",
    need: "Sürekli değişen ikinci el stoku güncel tutmak; hem almak hem eşyasını satmak isteyene ayrı, net bir yol sunmak.",
    built: "Alıcıya katalog ve sepet, satıcıya hızlı teklif formu sunan; ürünleri işletmenin kendisinin yönettiği site.",
    features: ["Kategorili ürün kataloğu ve sepet", "Eşyanı sat talebi ve hızlı teklif", "Müşteri hesabı ve e-posta doğrulama", "Müşteri yorumları", "Konya'ya özel yerel SEO sayfası"],
    manage: ["Ürün, kategori ve bannerlar", "Alış ve satış talepleri", "Mesajlar ve yorumlar", "Canlı ziyaretçi analitiği"],
  },
  {
    id: "akc", name: "AKC Oto Kılıf", sector: "otomotiv", place: "Türkiye", kind: "Ürün kataloğu ve panel",
    url: "https://akcotokilif.com", urlLabel: "akcotokilif.com", accent: "#2f7df6", shot: "/vitrin/akc.webp",
    need: "Özel dikim kılıf ve döşemeyi malzeme ve işçilik detayıyla anlatıp ziyaretçiyi hızla teklif istemeye yönlendirmek.",
    built: "Filtrelenip aranabilen ürün kataloğu, hizmet sayfaları ve işletmenin her şeyi kendisi güncellediği panel.",
    features: ["Filtreli, aranabilir katalog", "Hizmet detay sayfaları", "Sabit WhatsApp ve arama düğmeleri", "Google ile giriş ve müşteri profili", "Google'a hazır yapılandırılmış veri"],
    manage: ["Ürünler ve galeri", "Ana sayfa içerikleri", "Gelen teklif talepleri", "Ziyaretçi analitiği"],
  },
  {
    id: "servishazir", name: "Servis Hazır", sector: "otomotiv", place: "Türkiye geneli", kind: "Oto servis programı (web + mobil)", ownProduct: true,
    url: "https://servishazir.com", urlLabel: "servishazir.com", accent: "#2bd17e", shot: "/vitrin/servishazir.webp",
    need: "Oto servislerde kâğıt iş emri, kaybolan fotoğraflar ve \"aracım ne zaman hazır?\" telefonları.",
    built: "Aracı fotoğrafla teslim alıp işi aşama aşama takip eden, müşteriye WhatsApp'tan takip linki gönderen servis programı.",
    features: ["Fotoğraflı iş emri ve müşteri imzası", "WhatsApp durum mesajı ve takip linki", "Ek işi müşteriye kalem kalem onaylatma", "Logolu teslim raporu", "Barkodla stok ve etiket"],
    manage: ["İş emirleri ve aşamalar", "Teklif ve online randevu", "Stok", "Raporlar"],
  },
  {
    id: "randevun", name: "Senin Randevun", sector: "randevu", place: "Türkiye geneli", kind: "Randevu platformu + uygulamalar", ownProduct: true,
    url: "https://seninrandevun.com", urlLabel: "seninrandevun.com", accent: "#3fd07a", shot: "/vitrin/randevun.webp",
    need: "Randevuyla çalışan işletmeler müsaitlik, ekip ve müşteri takibini telefon ve mesajla yürütüyordu.",
    built: "Müşterinin işletmeyi bulup randevu aldığı, işletmenin tüm operasyonunu yönettiği platform ve mobil uygulamaları.",
    features: ["Adım adım online randevu", "SMS doğrulama ve hatırlatma", "Canlı sıra ve bekleme listesi", "Apple Cüzdan randevu bileti", "iOS ve Android uygulama"],
    manage: ["Personel ve çalışma saatleri", "Hizmetler ve şubeler", "Müşteri kartları (CRM)", "Yorumlar"],
  },
  {
    id: "nakliyen", name: "Senin Nakliyen", sector: "nakliye", place: "81 il", kind: "Nakliye pazaryeri (web + mobil)", ownProduct: true,
    url: "https://seninnakliyen.com", urlLabel: "seninnakliyen.com", accent: "#7be35a", shot: "/vitrin/nakliyen.webp",
    need: "Kamyoncular dönüşte boş geliyor, az yükü olan firma ve aileler bütün kamyonu kiralamak zorunda kalıyordu.",
    built: "Kamyoncunun rotasını, yük sahibinin yükünü girdiği ve ikisini güzergâh üstünde buluşturan nakliye platformu.",
    features: ["Rota üstü yük eşleştirme", "Evden eve taşıma teklifi", "Hamal / taşıma ekibi çağırma", "Doğrulanmış kamyoncu ve teslim kodu", "Telefonla şifresiz giriş"],
    manage: ["Seferler ve yükler", "Teklifler", "Taşıma ekipleri", "Kullanıcı doğrulama"],
  },
];
