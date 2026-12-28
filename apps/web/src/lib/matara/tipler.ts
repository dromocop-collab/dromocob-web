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

/** Çek/senet durumu. Boş ("") eski kayıtlarda "portföyde" sayılır. */
export type EvrakDurum = "portfoy" | "tahsil" | "ciro" | "karsiliksiz";
export const EVRAK_DURUMLARI: { id: EvrakDurum; ad: string; kisa: string }[] = [
  { id: "portfoy", ad: "Portföyde (vadesini bekliyor)", kisa: "Portföyde" },
  { id: "tahsil", ad: "Tahsil edildi (bankadan geçti)", kisa: "Tahsil edildi" },
  { id: "ciro", ad: "Ciro edildi (başkasına verildi)", kisa: "Ciro edildi" },
  { id: "karsiliksiz", ad: "Karşılıksız / protestolu", kisa: "Karşılıksız" },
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

/** Hızlı durum değişikliği: yalnız verilen alanlar yazılır, noktanın kalanı ellenmez. */
export type DurumDegisim = { id: string; durum: Durum } & Partial<Pick<Nokta, "odeme" | "kapanis" | "acilis" | "tadim">>;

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
  /** Yalnız çek/senet tahsilatında. Eski kayıtlarda yok → portföyde. */
  evrakDurum?: EvrakDurum | "";
  /** Durumun değiştiği gün (karşılıksızda borcun geri yazıldığı gün). */
  evrakTarih?: string;
  /** Ciro edildiyse kime. */
  ciroKime?: string;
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
