// Matara Wine Cellar saha defteri: istemci ve sunucunun ortak tipleri.

export type Durum = "acik" | "kapali" | "gorusulecek" | "pesin" | "pasif";
export type OdemeSekli = "vadeli" | "pesin";
export type TahsilatYontemi = "nakit" | "havale" | "kart" | "cek" | "senet";

export const DURUMLAR: { id: Durum; ad: string; kisa: string }[] = [
  { id: "acik", ad: "Kış sezonunda açık", kisa: "Açık" },
  { id: "kapali", ad: "Kış sezonunda kapalı", kisa: "Kapalı" },
  { id: "gorusulecek", ad: "Görüşülecek", kisa: "Görüşülecek" },
  { id: "pesin", ad: "Sadece peşin çalışılacak", kisa: "Peşin" },
  { id: "pasif", ad: "Pasif / çalışılmıyor", kisa: "Pasif" },
];

export const YONTEMLER: { id: TahsilatYontemi; ad: string }[] = [
  { id: "nakit", ad: "Nakit" },
  { id: "havale", ad: "Havale / EFT" },
  { id: "kart", ad: "Kredi kartı" },
  { id: "cek", ad: "Çek" },
  { id: "senet", ad: "Senet" },
];

export const URUN_TURLERI = ["Kırmızı", "Beyaz", "Roze", "Köpüklü", "Tatlı", "Diğer"] as const;

export type Nokta = {
  id: string;
  no: number;
  ad: string;
  bolge: string;
  durum: Durum;
  odeme: OdemeSekli;
  vadeGun: number;
  iskonto: number; // yüzde, satışta varsayılan
  yetkili: string;
  telefon: string;
  adres: string;
  not: string;
  kapanis: string; // YYYY-MM-DD ya da ""
  acilis: string;
  tadim: string;
  ozelFiyat: Record<string, number>; // urunId → birim fiyat
  olusturma: number;
  guncelleme: number;
};

export type Urun = {
  id: string;
  ad: string;
  tur: string;
  hacim: number; // cl
  fiyat: number; // birim satış fiyatı (TL)
  stok: number | null;
  aktif: boolean;
  not: string;
  olusturma: number;
  guncelleme: number;
};

export type Kalem = { urunId: string; ad: string; adet: number; fiyat: number };

export type Hareket = {
  id: string;
  tip: "satis" | "tahsilat";
  noktaId: string;
  tarih: string; // YYYY-MM-DD
  tutar: number; // satışta iskontolu toplam, tahsilatta alınan
  // satış
  kalemler: Kalem[];
  iskonto: number; // yüzde
  vade: string; // YYYY-MM-DD ya da ""
  belgeNo: string;
  // tahsilat
  yontem: TahsilatYontemi | "";
  cekVade: string;
  not: string;
  olusturma: number;
  guncelleme: number;
};

export type Gorusme = {
  id: string;
  noktaId: string;
  tarih: string;
  metin: string;
  sonraki: string; // bir sonraki adım tarihi
  tamam: boolean;
  olusturma: number;
  guncelleme: number;
};

export type Veri = {
  noktalar: Nokta[];
  urunler: Urun[];
  hareketler: Hareket[];
  gorusmeler: Gorusme[];
};

export type Tur = "nokta" | "urun" | "hareket" | "gorusme";
