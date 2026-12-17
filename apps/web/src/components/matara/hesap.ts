import type { Gorusme, Hareket, Nokta, Veri } from "@/lib/matara/tipler";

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
export type Cari = {
  satis: number;
  tahsilat: number;
  bakiye: number;
  geciken: number;
  enEskiGecikme: string; // en eski ödenmemiş vadesi geçmiş satışın vadesi
  sonHareket: string;
  kalan: Map<string, number>; // satış id → ödenmemiş tutar
};

const vadeOf = (h: Hareket) => h.vade || h.tarih;

/** Tahsilatlar satışlara vade sırasıyla (en eski önce) dağıtılır. */
export function cariHesapla(hareketler: Hareket[], bugun: string): Map<string, Cari> {
  const grup = new Map<string, Hareket[]>();
  for (const h of hareketler) {
    if (!grup.has(h.noktaId)) grup.set(h.noktaId, []);
    grup.get(h.noktaId)!.push(h);
  }
  const sonuc = new Map<string, Cari>();
  for (const [id, liste] of grup) {
    const satislar = liste.filter((h) => h.tip === "satis").sort((a, b) => vadeOf(a).localeCompare(vadeOf(b)) || a.olusturma - b.olusturma);
    const satis = satislar.reduce((t, h) => t + h.tutar, 0);
    const tahsilat = liste.filter((h) => h.tip === "tahsilat").reduce((t, h) => t + h.tutar, 0);
    let havuz = tahsilat;
    let geciken = 0;
    let enEski = "";
    const kalan = new Map<string, number>();
    for (const s of satislar) {
      const odenen = Math.min(havuz, s.tutar);
      havuz -= odenen;
      const k = Math.round((s.tutar - odenen) * 100) / 100;
      if (k > 0.009) {
        kalan.set(s.id, k);
        if (vadeOf(s) < bugun) {
          geciken += k;
          if (!enEski) enEski = vadeOf(s);
        }
      }
    }
    const son = liste.reduce((m, h) => (h.tarih > m ? h.tarih : m), "");
    sonuc.set(id, { satis, tahsilat, bakiye: Math.round((satis - tahsilat) * 100) / 100, geciken: Math.round(geciken * 100) / 100, enEskiGecikme: enEski, sonHareket: son, kalan });
  }
  return sonuc;
}

export const BOS_CARI: Cari = { satis: 0, tahsilat: 0, bakiye: 0, geciken: 0, enEskiGecikme: "", sonHareket: "", kalan: new Map() };

/** Nokta için hesap ekstresi: tarih sırasıyla, yürüyen bakiyeyle. */
export function ekstre(hareketler: Hareket[], noktaId: string) {
  const liste = hareketler
    .filter((h) => h.noktaId === noktaId)
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.olusturma - b.olusturma);
  let bakiye = 0;
  return liste.map((h) => {
    bakiye += h.tip === "satis" ? h.tutar : -h.tutar;
    return { h, bakiye: Math.round(bakiye * 100) / 100 };
  });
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
    if (n.acilis) olaylar.push({ anahtar: `a-${n.id}`, tur: "acilis", tarih: n.acilis, noktaId: n.id, baslik: n.ad, ayrinti: "Sezon açılışı", gecikti: false });
  }
  for (const h of veri.hareketler) {
    if (h.tip === "satis") {
      const k = cari.get(h.noktaId)?.kalan.get(h.id);
      if (k) {
        const t = h.vade || h.tarih;
        olaylar.push({ anahtar: `v-${h.id}`, tur: "vade", tarih: t, noktaId: h.noktaId, baslik: ad.get(h.noktaId) || "?", ayrinti: `${tarihYaz(h.tarih)} satışı${h.belgeNo ? ` · ${h.belgeNo}` : ""}`, tutar: k, gecikti: t < bugun });
      }
    } else if (h.cekVade && h.cekVade >= gunEkle(bugun, -7)) {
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
