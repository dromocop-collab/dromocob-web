import "server-only";
import type { Durum } from "./tipler";

// "Noktalar: kış sezonu durumu" (Uğurcan Yiğit, Aralık 2026) listesinden ilk veri.
// Tarihler nottaki ifadeden: "başı" → ayın 1'i, "ortası" → 15'i, "sonu" → son günü, yalnız ay → 1'i.
// Notun asıl metni değişmeden durur.
type T = {
  no: number;
  ad: string;
  bolge: string;
  durum: Durum;
  not?: string;
  kapanis?: string;
  acilis?: string;
  tadim?: string;
};

export const TOHUM: T[] = [
  // Kış sezonunda açık olanlar (13)
  { no: 6, ad: "Chez Community Fethiye", bolge: "Fethiye", durum: "acik" },
  { no: 10, ad: "Dost Market Çalış", bolge: "Çalış", durum: "acik" },
  { no: 11, ad: "Dost Market Paspatur", bolge: "Paspatur", durum: "acik" },
  { no: 13, ad: "Germen Wine Store", bolge: "", durum: "acik" },
  { no: 15, ad: "House Of Marmaris", bolge: "Marmaris", durum: "acik", not: "Tadım için yeni ürünleri bekliyor." },
  { no: 19, ad: "Lal Coffee Fethiye", bolge: "Fethiye", durum: "acik" },
  { no: 21, ad: "Levissi Market", bolge: "", durum: "acik" },
  { no: 31, ad: "Seed Fethiye", bolge: "Fethiye", durum: "acik", not: "Yeni menü hazırlanıyor, görüşülüyor." },
  { no: 33, ad: "Teras Steak House", bolge: "", durum: "acik" },
  { no: 34, ad: "Yağmur Market Ortaca", bolge: "Ortaca", durum: "acik" },
  { no: 35, ad: "Yalıbaşı Söğüt", bolge: "Söğüt", durum: "acik" },
  { no: 36, ad: "Yengeç Fethiye", bolge: "Fethiye", durum: "acik" },
  { no: 37, ad: "Yeni Bi Hayal Restaurant Datça", bolge: "Datça", durum: "acik" },

  // Kış sezonunda kapalı olanlar (13)
  { no: 2, ad: "Beachfront Hotel", bolge: "", durum: "kapali", not: "Ekim sonu kapattı. 1 Nisan'da açılacak. Şubat başında tadım yapılacak.", kapanis: "2026-10-31", acilis: "2027-04-01", tadim: "2027-02-01" },
  { no: 3, ad: "Bunzo Port", bolge: "", durum: "kapali" },
  { no: 9, ad: "Dalya Söğüt", bolge: "Söğüt", durum: "kapali", not: "Ekim başı kapattı. Haziran başı açacak. Mayısta tadım yapılacak.", kapanis: "2026-10-01", acilis: "2027-06-01", tadim: "2027-05-01" },
  { no: 12, ad: "Esinti Söğüt Restoran", bolge: "Söğüt", durum: "kapali", not: "Ekim sonu kapattı. Mayıs başında açacak. Şubatta tadım yapılacak.", kapanis: "2026-10-31", acilis: "2027-05-01", tadim: "2027-02-01" },
  { no: 14, ad: "Göksun Premium Marmaris", bolge: "Marmaris", durum: "kapali" },
  { no: 16, ad: "Il Giardino Fethiye", bolge: "Fethiye", durum: "kapali", not: "Aralık başı kapattı. Haziran başında açılacak. Mayısta tadım yapılacak.", kapanis: "2026-12-01", acilis: "2027-06-01", tadim: "2027-05-01" },
  { no: 17, ad: "Kairos Valley Datça", bolge: "Datça", durum: "kapali" },
  { no: 24, ad: "Nautilus Söğüt", bolge: "Söğüt", durum: "kapali", not: "Ekim başı kapattı. Mayıs başı açacak. Şubatta tadım yapılacak.", kapanis: "2026-10-01", acilis: "2027-05-01", tadim: "2027-02-01" },
  { no: 25, ad: "Nil Kafe Datça", bolge: "Datça", durum: "kapali", not: "Kasım sonu kapattı. Yeni sezon menüsü için görüşülüyor.", kapanis: "2026-11-30" },
  { no: 26, ad: "Ölüdeniz Blu Otel", bolge: "Ölüdeniz", durum: "kapali", not: "Ekim sonu kapattı. Nisan ortası açacak. Şubatta tadım yapılacak.", kapanis: "2026-10-31", acilis: "2027-04-15", tadim: "2027-02-01" },
  { no: 28, ad: "Panjur Otel Söğüt", bolge: "Söğüt", durum: "kapali", not: "Eylül sonu kapattı. Haziran başında açacak. Nisanda tadım yapılacak.", kapanis: "2026-09-30", acilis: "2027-06-01", tadim: "2027-04-01" },
  { no: 30, ad: "Sea Valley Lodge Hotel", bolge: "", durum: "kapali" },
  { no: 39, ad: "Zeytin Pansiyon", bolge: "", durum: "kapali", not: "Ekim sonu kapattı. Nisan başında açacak. Martta tadım yapılacak.", kapanis: "2026-10-31", acilis: "2027-04-01", tadim: "2027-03-01" },

  // Görüşülecek olanlar (11)
  { no: 1, ad: "Adin Gusto Göcek", bolge: "Göcek", durum: "gorusulecek" },
  { no: 4, ad: "Cafe İnn Datça", bolge: "Datça", durum: "gorusulecek" },
  { no: 5, ad: "Casa Margot Hotel", bolge: "", durum: "gorusulecek" },
  { no: 7, ad: "Coşkun Market", bolge: "", durum: "gorusulecek" },
  { no: 18, ad: "La Boheme Dalyan", bolge: "Dalyan", durum: "gorusulecek" },
  { no: 20, ad: "Layla İnlice", bolge: "İnlice", durum: "gorusulecek" },
  { no: 22, ad: "Liman Market", bolge: "", durum: "gorusulecek" },
  { no: 23, ad: "Lotis Kitchen", bolge: "", durum: "gorusulecek" },
  { no: 27, ad: "Özdoğanlar Market", bolge: "", durum: "gorusulecek" },
  { no: 32, ad: "Sky Walk Babadağ", bolge: "Babadağ", durum: "gorusulecek" },
  { no: 38, ad: "Yunus Market", bolge: "", durum: "gorusulecek" },

  // Sadece peşin çalışılacak olanlar (2)
  { no: 8, ad: "Dadya Dosthane Datça", bolge: "Datça", durum: "pesin" },
  { no: 29, ad: "Port Side Fethiye", bolge: "Fethiye", durum: "pesin" },
];
