// Alacak, tahsilat planı, dönem raporu ve paylaşım metinleri: saf hesaplar (ekran yok).
import { YONTEMLER } from "@/lib/matara/tipler";
import type { Hareket, Nokta, Veri } from "@/lib/matara/tipler";
import { ayAdi, evrakDurumu, evrakMi, gecerliTahsilat, gunEkle, gunFarki, tarihYaz, tl, type Cari } from "./hesap";

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const yontemAd = (y: string) => YONTEMLER.find((x) => x.id === y)?.ad || "";

/** 17 Aralık 2026 */
export function tarihUzun(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${AYLAR[m - 1]} ${y}`;
}

// ── Telefon / WhatsApp ──
export function telLink(tel: string) {
  const r = tel.replace(/\D/g, "");
  return r.startsWith("0") ? `+9${r}` : r.startsWith("90") ? `+${r}` : r ? `+90${r}` : "";
}
/** Yalnız wa.me bağlantısı üretir; mesajı kullanıcı WhatsApp'ta kendisi gönderir. */
export function waLink(tel: string, metin?: string) {
  const r = telLink(tel).replace("+", "");
  return r ? `https://wa.me/${r}${metin ? `?text=${encodeURIComponent(metin)}` : ""}` : "";
}

/** Metni paylaşır: telefon varsa WhatsApp'ı açar, yoksa sistemin paylaş menüsü, o da yoksa panoya kopyalar. */
export async function paylas(metin: string, tel?: string): Promise<"wa" | "paylas" | "kopya" | "iptal"> {
  const wa = tel ? waLink(tel, metin) : "";
  if (wa) {
    window.open(wa, "_blank", "noopener");
    return "wa";
  }
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ text: metin });
      return "paylas";
    } catch {
      return "iptal";
    }
  }
  await navigator.clipboard?.writeText(metin).catch(() => undefined);
  return "kopya";
}

// ── Takvim yardımcıları ──
/** Haftanın son günü (Pazar). */
export function haftaninSonu(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const gun = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Pazar
  return gunEkle(iso, (7 - gun) % 7);
}
export function ayEkle(ay: string, n: number) {
  const [y, m] = ay.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return t.toISOString().slice(0, 7);
}
export const ayinSonu = (ay: string) => gunEkle(`${ayEkle(ay, 1)}-01`, -1);

// ── Tahsilat planı: açık satış vadeleri + portföydeki çek/senet vadeleri ──
export type PlanOge = {
  anahtar: string;
  tur: "satis" | "evrak";
  tarih: string;
  noktaId: string;
  tutar: number;
  h: Hareket;
};

export function tahsilatPlani(veri: Veri, cari: Map<string, Cari>): PlanOge[] {
  const liste: PlanOge[] = [];
  for (const h of veri.hareketler) {
    if (h.tip === "satis") {
      const k = cari.get(h.noktaId)?.kalan.get(h.id);
      if (k) liste.push({ anahtar: `s-${h.id}`, tur: "satis", tarih: h.vade || h.tarih, noktaId: h.noktaId, tutar: k, h });
    } else if (evrakMi(h) && h.cekVade && evrakDurumu(h) === "portfoy") {
      liste.push({ anahtar: `e-${h.id}`, tur: "evrak", tarih: h.cekVade, noktaId: h.noktaId, tutar: h.tutar, h });
    }
  }
  return liste.sort((a, b) => a.tarih.localeCompare(b.tarih) || b.tutar - a.tutar);
}

export type PlanGrup = { anahtar: string; ad: string; alt: string; uyari?: boolean; toplam: number; liste: PlanOge[] };

export function planGrupla(liste: PlanOge[], bugun: string): PlanGrup[] {
  const hs = haftaninSonu(bugun);
  const ghs = gunEkle(hs, 7);
  const gruplar = new Map<string, PlanGrup>();
  const ekle = (anahtar: string, ad: string, alt: string, o: PlanOge, uyari?: boolean) => {
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { anahtar, ad, alt, uyari, toplam: 0, liste: [] });
    const g = gruplar.get(anahtar)!;
    g.liste.push(o);
    g.toplam += o.tutar;
  };
  for (const o of liste) {
    if (o.tarih < bugun) ekle("gecikmis", "Vadesi geçenler", "Tahsil edilmeyi bekliyor", o, true);
    else if (o.tarih === bugun) ekle("bugun", "Bugün", tarihUzun(bugun), o);
    else if (o.tarih <= hs) ekle("hafta", "Bu hafta", `${tarihYaz(gunEkle(bugun, 1))} – ${tarihYaz(hs)}`, o);
    else if (o.tarih <= ghs) ekle("gelecek", "Gelecek hafta", `${tarihYaz(gunEkle(hs, 1))} – ${tarihYaz(ghs)}`, o);
    else ekle(o.tarih.slice(0, 7), ayAdi(o.tarih.slice(0, 7)), "", o);
  }
  return [...gruplar.values()];
}

/** Bir tutarın açık satışlara (vade sırasıyla) nasıl düşeceği: hızlı tahsilat önizlemesi. */
export function dagilimOnizle(acik: { h: Hareket; kalan: number }[], tutar: number) {
  let kalanT = Math.round(tutar * 100);
  const sonuc: { h: Hareket; kalan: number; dusen: number; kapanir: boolean }[] = [];
  for (const a of acik) {
    if (kalanT <= 0) break;
    const k = Math.round(a.kalan * 100);
    const al = Math.min(k, kalanT);
    kalanT -= al;
    sonuc.push({ h: a.h, kalan: a.kalan, dusen: al / 100, kapanir: al >= k });
  }
  return { sonuc, avans: kalanT / 100 };
}

export function acikSatislar(veri: Veri, c: Cari, noktaId: string) {
  return veri.hareketler
    .filter((h) => h.noktaId === noktaId && h.tip === "satis" && c.kalan.has(h.id))
    .sort((a, b) => (a.vade || a.tarih).localeCompare(b.vade || b.tarih) || a.tarih.localeCompare(b.tarih) || a.olusturma - b.olusturma)
    .map((h) => ({ h, kalan: c.kalan.get(h.id)! }));
}

// ── Para yazıyla (makbuz) ──
const BIR = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const ON = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
function ucBasamak(n: number) {
  const y = Math.floor(n / 100);
  const o = Math.floor((n % 100) / 10);
  const b = n % 10;
  return [y ? (y === 1 ? "yüz" : `${BIR[y]} yüz`) : "", ON[o], BIR[b]].filter(Boolean).join(" ");
}
export function yaziyla(tutar: number) {
  const k = Math.round(Math.abs(tutar) * 100);
  let lira = Math.floor(k / 100);
  const kr = k % 100;
  if (!lira && !kr) return "sıfır Türk lirası";
  const ad = ["", "bin", "milyon", "milyar"];
  const parca: string[] = [];
  for (let i = 0; lira > 0 && i < ad.length; i++) {
    const g = lira % 1000;
    if (g) parca.unshift(i === 1 && g === 1 ? "bin" : `${ucBasamak(g)}${ad[i] ? ` ${ad[i]}` : ""}`);
    lira = Math.floor(lira / 1000);
  }
  return [parca.length ? `${parca.join(" ")} Türk lirası` : "", kr ? `${ucBasamak(kr)} kuruş` : ""].filter(Boolean).join(" ");
}

export function makbuzNo(h: Hareket) {
  return `M-${h.tarih.slice(2).replace(/-/g, "")}-${h.id.slice(0, 4).toUpperCase()}`;
}

// ── Dönem raporu ──
export type DonemRapor = ReturnType<typeof donemRaporu>;

export function donemRaporu(veri: Veri, bas: string, bit: string) {
  const ici = (h: Hareket) => h.tarih >= bas && h.tarih <= bit;
  const nk = new Map(veri.noktalar.map((n) => [n.id, n]));
  const satislar = veri.hareketler.filter((h) => h.tip === "satis" && ici(h));
  const tahsilatlar = veri.hareketler.filter((h) => gecerliTahsilat(h) && ici(h));
  const satis = satislar.reduce((t, h) => t + h.tutar, 0);
  const tahsilat = tahsilatlar.reduce((t, h) => t + h.tutar, 0);

  const urun = new Map<string, { ad: string; adet: number; tutar: number }>();
  const nokta = new Map<string, { n: Nokta | undefined; id: string; satis: number; tahsilat: number; sise: number }>();
  const bolge = new Map<string, { ad: string; satis: number; tahsilat: number; noktalar: Set<string> }>();
  const yontem = new Map<string, number>();
  const nGet = (id: string) => {
    if (!nokta.has(id)) nokta.set(id, { n: nk.get(id), id, satis: 0, tahsilat: 0, sise: 0 });
    return nokta.get(id)!;
  };
  const bGet = (id: string) => {
    const ad = nk.get(id)?.bolge || "Bölgesiz";
    if (!bolge.has(ad)) bolge.set(ad, { ad, satis: 0, tahsilat: 0, noktalar: new Set() });
    return bolge.get(ad)!;
  };
  let sise = 0;
  for (const h of satislar) {
    const x = nGet(h.noktaId);
    x.satis += h.tutar;
    const b = bGet(h.noktaId);
    b.satis += h.tutar;
    b.noktalar.add(h.noktaId);
    for (const k of h.kalemler) {
      sise += k.adet;
      x.sise += k.adet;
      const anahtar = k.urunId || k.ad;
      if (!urun.has(anahtar)) urun.set(anahtar, { ad: veri.urunler.find((u) => u.id === k.urunId)?.ad || k.ad || "Adsız", adet: 0, tutar: 0 });
      const u = urun.get(anahtar)!;
      u.adet += k.adet;
      u.tutar += k.adet * k.fiyat * (1 - (h.iskonto || 0) / 100);
    }
  }
  for (const h of tahsilatlar) {
    nGet(h.noktaId).tahsilat += h.tutar;
    bGet(h.noktaId).tahsilat += h.tutar;
    yontem.set(h.yontem || "nakit", (yontem.get(h.yontem || "nakit") || 0) + h.tutar);
  }
  // Aynı uzunluktaki önceki dönem: değişim oranı için.
  const uzunluk = gunFarki(bas, bit) + 1;
  const oBas = gunEkle(bas, -uzunluk);
  const oBit = gunEkle(bas, -1);
  const oIci = (h: Hareket) => h.tarih >= oBas && h.tarih <= oBit;
  const onceSatis = veri.hareketler.filter((h) => h.tip === "satis" && oIci(h)).reduce((t, h) => t + h.tutar, 0);
  const onceTahsilat = veri.hareketler.filter((h) => gecerliTahsilat(h) && oIci(h)).reduce((t, h) => t + h.tutar, 0);

  return {
    satis,
    tahsilat,
    oran: satis > 0 ? tahsilat / satis : null,
    sise,
    satisSayi: satislar.length,
    tahsilatSayi: tahsilatlar.length,
    aktifNokta: new Set(satislar.map((h) => h.noktaId)).size,
    ortSepet: satislar.length ? satis / satislar.length : 0,
    onceSatis,
    onceTahsilat,
    urunler: [...urun.values()].sort((a, b) => b.tutar - a.tutar),
    noktalar: [...nokta.values()].filter((x) => x.satis > 0 || x.tahsilat > 0).sort((a, b) => b.satis - a.satis || b.tahsilat - a.tahsilat),
    bolgeler: [...bolge.values()].sort((a, b) => b.satis - a.satis || b.tahsilat - a.tahsilat),
    yontemler: [...yontem.entries()].map(([id, tutar]) => ({ ad: yontemAd(id), tutar })).sort((a, b) => b.tutar - a.tutar),
  };
}

export function son12Ay(veri: Veri, sonAy: string) {
  const aylar = Array.from({ length: 12 }, (_, i) => ayEkle(sonAy, i - 11));
  const m = new Map(aylar.map((a) => [a, { ay: a, satis: 0, tahsilat: 0 }]));
  for (const h of veri.hareketler) {
    const x = m.get(h.tarih.slice(0, 7));
    if (!x) continue;
    if (h.tip === "satis") x.satis += h.tutar;
    else if (gecerliTahsilat(h)) x.tahsilat += h.tutar;
  }
  return aylar.map((a) => m.get(a)!);
}

/** Değişim yüzdesi metni: "+12%" / "−8%"; önceki dönem boşsa null. */
export function degisim(simdi: number, once: number) {
  if (!once) return null;
  const y = Math.round(((simdi - once) / once) * 100);
  // Önceki dönem çok küçükse oran anlamsızlaşır (+%5000 gibi): gösterme.
  if (Math.abs(y) > 300) return null;
  return y === 0 ? "aynı" : `${y > 0 ? "+" : "−"}%${Math.abs(y)}`;
}

// ── Paylaşım metinleri (yalnız hazır metin; gönderimi kullanıcı yapar) ──
export function hatirlatmaMetni(n: Nokta, c: Cari, veri: Veri, bugun: string) {
  const selam = n.yetkili ? `Merhaba ${n.yetkili},` : "Merhaba,";
  const yakin = acikSatislar(veri, c, n.id).find((x) => (x.h.vade || x.h.tarih) >= bugun);
  const govde = c.geciken > 0
    ? `${tarihUzun(bugun)} itibarıyla ${n.ad} hesabında ${tl(c.geciken)} tutarında vadesi geçmiş ödeme görünüyor (en eski vade ${tarihUzun(c.enEskiGecikme)}). Toplam bakiye ${tl(c.bakiye)}.`
    : `${n.ad} hesabında ${tl(c.bakiye)} bakiye bulunuyor${yakin ? `; en yakın vade ${tarihUzun(yakin.h.vade || yakin.h.tarih)} (${tl(yakin.kalan)})` : ""}.`;
  return `${selam}\n\nMatara Wine Cellar'dan yazıyorum. ${govde}\n\nUygun olduğunuz bir gün ödemeyi planlayabilirsek seviniriz. İsterseniz hesap ekstresini de hemen gönderebilirim.\n\nİyi çalışmalar.`;
}

export function makbuzMetni(h: Hareket, n: Nokta | undefined, c: Cari) {
  const evrak = evrakMi(h) && h.cekVade ? ` (vade ${tarihUzun(h.cekVade)})` : "";
  return `Merhaba,\n\n${tarihUzun(h.tarih)} tarihinde ${n?.ad || ""} adına ${tl(h.tutar)} tutarında ödemeniz ${yontemAd(h.yontem).toLocaleLowerCase("tr")} olarak alınmıştır${evrak}.\nMakbuz no: ${makbuzNo(h)}\nGüncel bakiye: ${tl(c.bakiye)}\n\nTeşekkür ederiz.\nMatara Wine Cellar`;
}

export function ekstreMetni(n: Nokta, d: { devir: number; satirlar: { tarih: string; borc: number; alacak: number; bakiye: number; iade: boolean; h: Hareket }[]; kapanis: number }, bas: string, bit: string, c: Cari) {
  const satir = d.satirlar.slice(-25).map((x) => {
    const ad = x.iade ? "Karşılıksız evrak" : x.h.tip === "satis" ? `Satış${x.h.belgeNo ? ` ${x.h.belgeNo}` : ""}` : `Tahsilat (${yontemAd(x.h.yontem)})`;
    return `${tarihYaz(x.tarih)} · ${ad} · ${x.borc ? tl(x.borc) : `−${tl(x.alacak)}`} → ${tl(x.bakiye)}`;
  });
  const fazla = d.satirlar.length > 25 ? `\n(… ${d.satirlar.length - 25} önceki satır yazdırılan ekstrede)` : "";
  return [
    `Merhaba, Matara Wine Cellar · ${n.ad} hesap ekstresi`,
    `${bas ? tarihUzun(bas) : "Başlangıç"} – ${tarihUzun(bit)}`,
    "",
    bas ? `Devir: ${tl(d.devir)}` : "",
    ...satir,
    fazla,
    "",
    `Bakiye: ${tl(d.kapanis)}`,
    c.geciken ? `Vadesi geçen: ${tl(c.geciken)}` : "",
    "",
    "Teşekkürler.",
  ].join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
