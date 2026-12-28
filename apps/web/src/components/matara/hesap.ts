import type { EvrakDurum, Gorusme, Hareket, Nokta, Veri } from "@/lib/matara/tipler";

// ── Biçim ──
const tlTam = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
const tlKurus = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const tl = (n: number) => {
  const x = Math.round((n || 0) * 100) / 100;
  return Number.isInteger(x) ? tlTam.format(x) : tlKurus.format(x);
};
export const tlKisa = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `₺${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} mn`;
  if (a >= 10_000) return `₺${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 0 })} bin`;
  return tl(n);
};

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const AY_KISA = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export function bugunISO() {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function gunEkle(iso: string, gun: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + gun));
  return t.toISOString().slice(0, 10);
}
export function gunFarki(a: string, b: string) {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}
export function tarihYaz(iso: string, yilGoster = true) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const yil = yilGoster && y !== new Date().getFullYear() ? ` ${y}` : "";
  return `${d} ${AY_KISA[m - 1]}${yil}`;
}
export const ayAdi = (ay: string) => {
  const [y, m] = ay.split("-").map(Number);
  return `${AYLAR[m - 1]} ${y}`;
};
export function goreceli(iso: string, bugun: string) {
  const f = gunFarki(bugun, iso);
  if (f === 0) return "bugün";
  if (f === 1) return "yarın";
  if (f === -1) return "dün";
  if (f > 0 && f < 7) return `${f} gün sonra`;
  if (f < 0 && f > -7) return `${-f} gün önce`;
  return tarihYaz(iso);
}

export const ara = (s: string) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

// ── Hesap ──
/** Yaşlandırma dilimleri: vadesi gelmemiş, 1–30, 31–60, 61–90, 90+ gün gecikmiş. */
export const YAS_DILIM = ["Vadesi gelmemiş", "1–30 gün", "31–60 gün", "61–90 gün", "90+ gün"] as const;
export type Risk = "yok" | "dusuk" | "orta" | "yuksek";
export type Pay = { satisId: string; tutar: number };

export type Cari = {
  satis: number;
  tahsilat: number; // karşılıksız çıkan evrak hariç
  bakiye: number;
  geciken: number;
  enEskiGecikme: string; // en eski ödenmemiş vadesi geçmiş satışın vadesi
  sonHareket: string;
  kalan: Map<string, number>; // satış id → ödenmemiş tutar
  /** Tahsilat id → düştüğü satışlar (vade sırasıyla). Artan kısım avanstır. */
  dagilim: Map<string, Pay[]>;
  /** Satış id → kapandığı gün (son payın tahsilat tarihi). */
  kapanis: Map<string, string>;
  /** Kapanan satışlarda satıştan ödemeye ortalama gün (tutar ağırlıklı); hiç kapanan yoksa null. */
  odemeGun: number | null;
  /** Açık bakiyenin yaşlandırması, YAS_DILIM sırasıyla. */
  yas: number[];
  /** En eski açık vadenin kaç gün geçtiği (gecikme yoksa 0). */
  gecikmeGun: number;
  karsiliksiz: number; // karşılıksız çıkan evrak sayısı
  risk: Risk;
  riskNeden: string;
};

const vadeOf = (h: Hareket) => h.vade || h.tarih;
const kurus = (n: number) => Math.round((n || 0) * 100);

/** Çek/senet tahsilatının durumu (eski kayıtlarda alan yok → portföyde). */
export const evrakDurumu = (h: Hareket): EvrakDurum => (h.evrakDurum || "portfoy") as EvrakDurum;
export const evrakMi = (h: Hareket) => h.tip === "tahsilat" && (h.yontem === "cek" || h.yontem === "senet");
/** Karşılıksız çıkan evrak tahsilat sayılmaz: borç geri açılır. */
export const gecerliTahsilat = (h: Hareket) => h.tip === "tahsilat" && !(evrakMi(h) && h.evrakDurum === "karsiliksiz");

export function yasDilimi(vade: string, bugun: string) {
  const g = gunFarki(vade, bugun);
  return g <= 0 ? 0 : g <= 30 ? 1 : g <= 60 ? 2 : g <= 90 ? 3 : 4;
}

/**
 * Tahsilatlar tarih sırasıyla, açık satışlara vade sırasıyla (en eski önce) dağıtılır.
 * Toplam ve sıra aynı olduğu için kalanlar eski "havuz" hesabıyla birebir aynıdır;
 * ek olarak hangi tahsilatın hangi satışı kapattığı ve kapanış günleri de çıkar.
 */
export function cariHesapla(hareketler: Hareket[], bugun: string): Map<string, Cari> {
  const grup = new Map<string, Hareket[]>();
  for (const h of hareketler) {
    if (!grup.has(h.noktaId)) grup.set(h.noktaId, []);
    grup.get(h.noktaId)!.push(h);
  }
  const sonuc = new Map<string, Cari>();
  for (const [id, liste] of grup) {
    const satislar = liste.filter((h) => h.tip === "satis").sort((a, b) => vadeOf(a).localeCompare(vadeOf(b)) || a.tarih.localeCompare(b.tarih) || a.olusturma - b.olusturma);
    const tahsilatlar = liste.filter(gecerliTahsilat).sort((a, b) => a.tarih.localeCompare(b.tarih) || a.olusturma - b.olusturma);
    const acik = satislar.map((s) => ({ s, k: kurus(s.tutar) }));
    const dagilim = new Map<string, Pay[]>();
    const kapanis = new Map<string, string>();
    let i = 0;
    for (const t of tahsilatlar) {
      let kalanT = kurus(t.tutar);
      const paylar: Pay[] = [];
      while (kalanT > 0 && i < acik.length) {
        const a = acik[i];
        const al = Math.min(kalanT, a.k);
        a.k -= al;
        kalanT -= al;
        if (al > 0) paylar.push({ satisId: a.s.id, tutar: al / 100 });
        if (a.k <= 0) {
          kapanis.set(a.s.id, t.tarih > a.s.tarih ? t.tarih : a.s.tarih);
          i++;
        }
      }
      dagilim.set(t.id, paylar);
    }

    const kalan = new Map<string, number>();
    const yas = [0, 0, 0, 0, 0];
    let geciken = 0;
    let enEski = "";
    for (const a of acik) {
      if (a.k <= 0) continue;
      const k = a.k / 100;
      kalan.set(a.s.id, k);
      const v = vadeOf(a.s);
      yas[yasDilimi(v, bugun)] += k;
      if (v < bugun) {
        geciken += k;
        if (!enEski) enEski = v;
      }
    }
    let agirlik = 0;
    let gunTop = 0;
    for (const s of satislar) {
      const kp = kapanis.get(s.id);
      if (!kp || kalan.has(s.id)) continue;
      agirlik += s.tutar;
      gunTop += s.tutar * Math.max(0, gunFarki(s.tarih, kp));
    }
    const satis = satislar.reduce((t, h) => t + h.tutar, 0);
    const tahsilat = tahsilatlar.reduce((t, h) => t + h.tutar, 0);
    const bakiye = Math.round((satis - tahsilat) * 100) / 100;
    const gecikmeGun = enEski ? gunFarki(enEski, bugun) : 0;
    const karsiliksiz = liste.filter((h) => evrakMi(h) && h.evrakDurum === "karsiliksiz").length;
    const r = riskBul(bakiye, geciken, gecikmeGun, karsiliksiz);
    const son = liste.reduce((m, h) => (h.tarih > m ? h.tarih : m), "");
    sonuc.set(id, {
      satis, tahsilat, bakiye, geciken: Math.round(geciken * 100) / 100, enEskiGecikme: enEski, sonHareket: son, kalan, dagilim, kapanis,
      odemeGun: agirlik ? Math.round(gunTop / agirlik) : null,
      yas: yas.map((x) => Math.round(x * 100) / 100), gecikmeGun, karsiliksiz, risk: r[0], riskNeden: r[1],
    });
  }
  return sonuc;
}

function riskBul(bakiye: number, geciken: number, gun: number, karsiliksiz: number): [Risk, string] {
  if (bakiye <= 0) return ["yok", ""];
  if (karsiliksiz) return ["yuksek", `${karsiliksiz} karşılıksız evrak`];
  if (gun > 60) return ["yuksek", `${gun} gündür ödenmeyen vade`];
  if (gun > 15 || (geciken > 0 && geciken >= bakiye * 0.5)) return ["orta", `${gun} gün gecikme`];
  if (geciken > 0) return ["dusuk", `${gun} gün gecikme`];
  return ["dusuk", "Vadesi geçen yok"];
}
export const RISK_AD: Record<Risk, string> = { yok: "Kapalı", dusuk: "Düşük risk", orta: "Orta risk", yuksek: "Yüksek risk" };
export const RISK_SIRA: Record<Risk, number> = { yuksek: 3, orta: 2, dusuk: 1, yok: 0 };

export const BOS_CARI: Cari = {
  satis: 0, tahsilat: 0, bakiye: 0, geciken: 0, enEskiGecikme: "", sonHareket: "", kalan: new Map(), dagilim: new Map(), kapanis: new Map(),
  odemeGun: null, yas: [0, 0, 0, 0, 0], gecikmeGun: 0, karsiliksiz: 0, risk: "yok", riskNeden: "",
};

export type EkstreSatir = {
  anahtar: string;
  tarih: string;
  h: Hareket;
  /** Karşılıksız çıkan evrakın borca geri yazıldığı satır. */
  iade: boolean;
  borc: number;
  alacak: number;
  bakiye: number;
};

/** Nokta için hesap ekstresi: tarih sırasıyla, yürüyen bakiyeyle. Karşılıksız evrak ayrı bir borç satırıyla geri yazılır. */
export function ekstre(hareketler: Hareket[], noktaId: string): EkstreSatir[] {
  const satirlar: Omit<EkstreSatir, "bakiye">[] = [];
  for (const h of hareketler) {
    if (h.noktaId !== noktaId) continue;
    if (h.tip === "satis") satirlar.push({ anahtar: h.id, tarih: h.tarih, h, iade: false, borc: h.tutar, alacak: 0 });
    else {
      satirlar.push({ anahtar: h.id, tarih: h.tarih, h, iade: false, borc: 0, alacak: h.tutar });
      if (evrakMi(h) && h.evrakDurum === "karsiliksiz") {
        const t = h.evrakTarih || h.cekVade || h.tarih;
        satirlar.push({ anahtar: `${h.id}-iade`, tarih: t < h.tarih ? h.tarih : t, h, iade: true, borc: h.tutar, alacak: 0 });
      }
    }
  }
  satirlar.sort((a, b) => a.tarih.localeCompare(b.tarih) || Number(a.iade) - Number(b.iade) || a.h.olusturma - b.h.olusturma);
  let bakiye = 0;
  return satirlar.map((x) => {
    bakiye = Math.round((bakiye + x.borc - x.alacak) * 100) / 100;
    return { ...x, bakiye };
  });
}

/** Tarih aralığı ekstresi: aralıktan önceki hareketler devir olarak tek satıra toplanır. */
export function donemEkstre(hareketler: Hareket[], noktaId: string, bas: string, bit: string) {
  const hepsi = ekstre(hareketler, noktaId);
  const once = bas ? hepsi.filter((x) => x.tarih < bas) : [];
  const devir = once.length ? once[once.length - 1].bakiye : 0;
  const satirlar = hepsi.filter((x) => (!bas || x.tarih >= bas) && (!bit || x.tarih <= bit));
  const borc = satirlar.reduce((t, x) => t + x.borc, 0);
  const alacak = satirlar.reduce((t, x) => t + x.alacak, 0);
  return { devir, satirlar, borc, alacak, kapanis: Math.round((devir + borc - alacak) * 100) / 100 };
}

export function birimFiyat(nokta: Nokta | undefined, urunId: string, liste: number) {
  return nokta?.ozelFiyat?.[urunId] || liste;
}

// ── Ajanda ──
export type OlayTur = "tadim" | "acilis" | "kapanis" | "vade" | "cek" | "gorusme";
export type Olay = {
  anahtar: string;
  tur: OlayTur;
  tarih: string;
  noktaId: string;
  baslik: string;
  ayrinti: string;
  tutar?: number;
  gorusme?: Gorusme;
  gecikti: boolean;
};

export const OLAY_AD: Record<OlayTur, string> = {
  tadim: "Tadım",
  acilis: "Açılış",
  kapanis: "Kapanış",
  vade: "Tahsilat vadesi",
  cek: "Çek / senet vadesi",
  gorusme: "Görüşme",
};

export function ajanda(veri: Veri, cari: Map<string, Cari>, bugun: string): Olay[] {
  const ad = new Map(veri.noktalar.map((n) => [n.id, n.ad]));
  const olaylar: Olay[] = [];
  for (const n of veri.noktalar) {
    if (n.durum === "pasif") continue;
    if (n.tadim) olaylar.push({ anahtar: `t-${n.id}`, tur: "tadim", tarih: n.tadim, noktaId: n.id, baslik: n.ad, ayrinti: "Tadım planlandı", gecikti: false });
    // Zaten açık olan noktanın eski açılış tarihi ajandayı doldurmasın.
    if (n.acilis && n.durum !== "acik" && n.durum !== "pesin") olaylar.push({ anahtar: `a-${n.id}`, tur: "acilis", tarih: n.acilis, noktaId: n.id, baslik: n.ad, ayrinti: "Sezon açılışı", gecikti: false });
  }
  for (const h of veri.hareketler) {
    if (h.tip === "satis") {
      const k = cari.get(h.noktaId)?.kalan.get(h.id);
      if (k) {
        const t = h.vade || h.tarih;
        olaylar.push({ anahtar: `v-${h.id}`, tur: "vade", tarih: t, noktaId: h.noktaId, baslik: ad.get(h.noktaId) || "?", ayrinti: `${tarihYaz(h.tarih)} satışı${h.belgeNo ? ` · ${h.belgeNo}` : ""}`, tutar: k, gecikti: t < bugun });
      }
    } else if (h.cekVade && evrakMi(h) && evrakDurumu(h) === "portfoy" && h.cekVade >= gunEkle(bugun, -7)) {
      olaylar.push({ anahtar: `c-${h.id}`, tur: "cek", tarih: h.cekVade, noktaId: h.noktaId, baslik: ad.get(h.noktaId) || "?", ayrinti: h.yontem === "senet" ? "Senet vadesi" : "Çek vadesi", tutar: h.tutar, gecikti: false });
    }
  }
  for (const g of veri.gorusmeler) {
    if (g.sonraki && !g.tamam) {
      olaylar.push({ anahtar: `g-${g.id}`, tur: "gorusme", tarih: g.sonraki, noktaId: g.noktaId, baslik: ad.get(g.noktaId) || "?", ayrinti: g.metin, gorusme: g, gecikti: g.sonraki < bugun });
    }
  }
  return olaylar.sort((a, b) => a.tarih.localeCompare(b.tarih));
}

// ── Dışa aktarma ──
export function csvIndir(ad: string, satirlar: (string | number)[][]) {
  const kac = (v: string | number) => {
    const s = String(v ?? "");
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const metin = "﻿" + satirlar.map((r) => r.map(kac).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([metin], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const sayiOku = (s: string) => {
  const n = Number(String(s).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
