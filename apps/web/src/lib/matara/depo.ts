import "server-only";
import type { QuerySnapshot } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase.admin";
import { TOHUM } from "./tohum";
import { DURUMLAR, EVRAK_DURUMLARI, YONTEMLER } from "./tipler";
import type { Gorusme, Hareket, Kalem, Nokta, Tur, Urun, Veri } from "./tipler";

const KOLEKSIYON: Record<Tur, string> = {
  nokta: "matara_noktalar",
  urun: "matara_urunler",
  hareket: "matara_hareketler",
  gorusme: "matara_gorusmeler",
};

// ── Temizleyiciler: istemciden gelen her alan burada tipine zorlanır ──
const yazi = (v: unknown, max = 500) => String(v ?? "").trim().slice(0, max);
const sayi = (v: unknown, min = 0, max = 1e9) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0;
};
const para = (v: unknown) => Math.round(sayi(v, 0, 1e9) * 100) / 100;
const tarih = (v: unknown) => {
  const s = yazi(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
};
const bugun = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);

function noktaTemizle(v: Record<string, unknown>): Omit<Nokta, "id" | "olusturma" | "guncelleme"> {
  const durum = DURUMLAR.some((d) => d.id === v.durum) ? (v.durum as Nokta["durum"]) : "gorusulecek";
  const ozel: Record<string, number> = {};
  if (v.ozelFiyat && typeof v.ozelFiyat === "object") {
    for (const [k, f] of Object.entries(v.ozelFiyat as Record<string, unknown>).slice(0, 300)) {
      const p = para(f);
      if (p > 0 && /^[\w-]{1,40}$/.test(k)) ozel[k] = p;
    }
  }
  return {
    no: Math.round(sayi(v.no, 0, 100000)),
    ad: yazi(v.ad, 120) || "Adsız nokta",
    bolge: yazi(v.bolge, 60),
    durum,
    odeme: v.odeme === "pesin" ? "pesin" : "vadeli",
    vadeGun: Math.round(sayi(v.vadeGun, 0, 365)),
    iskonto: sayi(v.iskonto, 0, 100),
    yetkili: yazi(v.yetkili, 80),
    telefon: yazi(v.telefon, 30),
    adres: yazi(v.adres, 300),
    not: yazi(v.not, 2000),
    kapanis: tarih(v.kapanis),
    acilis: tarih(v.acilis),
    tadim: tarih(v.tadim),
    ozelFiyat: ozel,
  };
}

function urunTemizle(v: Record<string, unknown>): Omit<Urun, "id" | "olusturma" | "guncelleme"> {
  const stokHam = v.stok;
  return {
    ad: yazi(v.ad, 120) || "Adsız ürün",
    tur: yazi(v.tur, 30),
    hacim: Math.round(sayi(v.hacim, 0, 10000)),
    fiyat: para(v.fiyat),
    stok: stokHam === null || stokHam === "" || stokHam === undefined ? null : Math.round(sayi(stokHam, -1e6, 1e6)),
    aktif: v.aktif !== false,
    not: yazi(v.not, 500),
  };
}

function hareketTemizle(v: Record<string, unknown>): Omit<Hareket, "id" | "olusturma" | "guncelleme"> {
  const tip = v.tip === "tahsilat" ? "tahsilat" : "satis";
  const kalemler: Kalem[] = Array.isArray(v.kalemler)
    ? (v.kalemler as Record<string, unknown>[]).slice(0, 100).map((k) => ({
        urunId: yazi(k.urunId, 40),
        ad: yazi(k.ad, 120),
        adet: sayi(k.adet, 0, 100000),
        fiyat: para(k.fiyat),
      })).filter((k) => k.adet > 0 && (k.ad || k.urunId))
    : [];
  const iskonto = tip === "satis" ? sayi(v.iskonto, 0, 100) : 0;
  // Kalem varsa toplam sunucuda yeniden hesaplanır; yoksa girilen tutar kullanılır.
  let tutar = para(v.tutar);
  if (tip === "satis" && kalemler.length) {
    const brut = kalemler.reduce((t, k) => t + k.adet * k.fiyat, 0);
    tutar = Math.round(brut * (1 - iskonto / 100) * 100) / 100;
  }
  const yontem = YONTEMLER.some((y) => y.id === v.yontem) ? (v.yontem as Hareket["yontem"]) : tip === "tahsilat" ? "nakit" : "";
  const evrak = tip === "tahsilat" && (yontem === "cek" || yontem === "senet");
  const evrakDurum: Hareket["evrakDurum"] = evrak && EVRAK_DURUMLARI.some((d) => d.id === v.evrakDurum) ? (v.evrakDurum as Hareket["evrakDurum"]) : "";
  return {
    tip,
    noktaId: yazi(v.noktaId, 40),
    tarih: tarih(v.tarih) || bugun(),
    tutar,
    kalemler: tip === "satis" ? kalemler : [],
    iskonto,
    vade: tip === "satis" ? tarih(v.vade) : "",
    belgeNo: yazi(v.belgeNo, 40),
    yontem: tip === "tahsilat" ? yontem : "",
    cekVade: evrak ? tarih(v.cekVade) : "",
    // Çek/senet durumu: portföyde → tahsil / ciro / karşılıksız. Eski kayıtlarda alan yok (= portföyde).
    evrakDurum,
    evrakTarih: evrakDurum && evrakDurum !== "portfoy" ? tarih(v.evrakTarih) : "",
    ciroKime: evrakDurum === "ciro" ? yazi(v.ciroKime, 120) : "",
    not: yazi(v.not, 1000),
  };
}

function gorusmeTemizle(v: Record<string, unknown>): Omit<Gorusme, "id" | "olusturma" | "guncelleme"> {
  return {
    noktaId: yazi(v.noktaId, 40),
    tarih: tarih(v.tarih) || bugun(),
    metin: yazi(v.metin, 2000),
    sonraki: tarih(v.sonraki),
    tamam: v.tamam === true,
  };
}

const TEMIZLE = { nokta: noktaTemizle, urun: urunTemizle, hareket: hareketTemizle, gorusme: gorusmeTemizle };

// ── İlk veri: koleksiyon boşsa PDF'teki 39 nokta bir kez yüklenir ──
async function tohumla() {
  const db = adminDb();
  const ayarRef = db.collection("matara").doc("ayar");
  const ayar = (await ayarRef.get()).data() || {};
  if (ayar.tohum) return;
  const bos = (await db.collection(KOLEKSIYON.nokta).limit(1).get()).empty;
  const batch = db.batch();
  if (bos) {
    const simdi = Date.now();
    for (const t of TOHUM) {
      const ref = db.collection(KOLEKSIYON.nokta).doc();
      batch.set(ref, {
        ...noktaTemizle({ ...t, odeme: t.durum === "pesin" ? "pesin" : "vadeli", vadeGun: 30 }),
        olusturma: simdi,
        guncelleme: simdi,
      });
    }
  }
  batch.set(ayarRef, { tohum: true }, { merge: true });
  await batch.commit();
}

export async function hepsiniOku(): Promise<Veri> {
  await tohumla();
  const db = adminDb();
  const [n, u, h, g] = await Promise.all(
    (["nokta", "urun", "hareket", "gorusme"] as Tur[]).map((t) => db.collection(KOLEKSIYON[t]).get())
  );
  const al = <T,>(s: QuerySnapshot) => s.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T);
  return {
    noktalar: al<Nokta>(n).sort((a, b) => a.no - b.no),
    urunler: al<Urun>(u),
    hareketler: al<Hareket>(h),
    gorusmeler: al<Gorusme>(g),
  };
}

export async function kaydet(tur: Tur, ham: Record<string, unknown>) {
  const db = adminDb();
  const col = db.collection(KOLEKSIYON[tur]);
  const temiz = TEMIZLE[tur](ham) as Record<string, unknown>;
  const id = yazi(ham.id, 40);
  const simdi = Date.now();

  if ((tur === "hareket" || tur === "gorusme") && temiz.noktaId) {
    const n = await db.collection(KOLEKSIYON.nokta).doc(String(temiz.noktaId)).get();
    if (!n.exists) throw new Error("Nokta bulunamadı.");
  }
  if (tur === "nokta" && !temiz.no) {
    const son = await col.orderBy("no", "desc").limit(1).get();
    temiz.no = ((son.docs[0]?.data().no as number) || 0) + 1;
  }

  if (id) {
    const ref = col.doc(id);
    const eski = await ref.get();
    if (!eski.exists) throw new Error("Kayıt bulunamadı.");
    await ref.set({ ...temiz, guncelleme: simdi }, { merge: false });
    return { ...(eski.data() as object), ...temiz, id, guncelleme: simdi };
  }
  const ref = col.doc();
  const kayit = { ...temiz, olusturma: simdi, guncelleme: simdi };
  await ref.set(kayit);
  return { ...kayit, id: ref.id };
}

/** Bir ya da daha çok noktanın durumunu (ve verildiyse sezon tarihlerini) değiştirir. Hepsi ya da hiçbiri. */
export async function durumDegistir(ham: unknown[]) {
  const db = adminDb();
  const simdi = Date.now();
  const batch = db.batch();
  const sonuc: Record<string, unknown>[] = [];
  for (const h of ham) {
    const v = (h && typeof h === "object" ? h : {}) as Record<string, unknown>;
    const id = yazi(v.id, 40);
    if (!/^[\w-]+$/.test(id) || !DURUMLAR.some((d) => d.id === v.durum)) throw new Error("Geçersiz durum.");
    const alan: Record<string, unknown> = { durum: v.durum, guncelleme: simdi };
    if (v.odeme !== undefined) alan.odeme = v.odeme === "pesin" ? "pesin" : "vadeli";
    for (const k of ["kapanis", "acilis", "tadim"]) if (v[k] !== undefined) alan[k] = tarih(v[k]);
    batch.update(db.collection(KOLEKSIYON.nokta).doc(id), alan);
    sonuc.push({ id, ...alan });
  }
  try {
    await batch.commit();
  } catch (e) {
    if ((e as { code?: number }).code === 5) throw new Error("Nokta bulunamadı, sayfayı yenileyin.");
    throw e;
  }
  return sonuc;
}

export async function sil(tur: Tur, id: string) {
  const db = adminDb();
  if (tur === "nokta") {
    const bagli = await db.collection(KOLEKSIYON.hareket).where("noktaId", "==", id).limit(1).get();
    if (!bagli.empty) throw new Error("Bu noktanın satış/tahsilat kaydı var. Silmek yerine durumunu 'Pasif' yapın.");
    const gor = await db.collection(KOLEKSIYON.gorusme).where("noktaId", "==", id).get();
    const batch = db.batch();
    gor.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(db.collection(KOLEKSIYON.nokta).doc(id));
    await batch.commit();
    return;
  }
  await db.collection(KOLEKSIYON[tur]).doc(id).delete();
}

export const TURLER = Object.keys(KOLEKSIYON) as Tur[];
