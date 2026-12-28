"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { DURUMLAR } from "@/lib/matara/tipler";
import type { Durum, DurumDegisim, Nokta } from "@/lib/matara/tipler";
import { Alan, Sayfa, Secenek, useMatara } from "./baglam";
import { gunFarki, tarihYaz } from "./hesap";
import s from "./matara.module.css";

// Açık/kapalı anahtarı ve sezon durumu. Peşin noktalar "açık" sayılır: kapatılıp yeniden
// açılınca ödeme şeklinden tanınıp yine "peşin" olarak döner.

export const calisiyorMu = (d: Durum) => d === "acik" || d === "pesin";
export const acikDurum = (n: Nokta): Durum => (n.odeme === "pesin" ? "pesin" : "acik");
const ikili = (d: Durum) => calisiyorMu(d) || d === "kapali";

/** Kapalı noktanın açılışına kalan süre: "94 gün kaldı", "bugün açılıyor", "3 gün geçti". */
export function acilisYazi(acilis: string, bugun: string) {
  const g = gunFarki(bugun, acilis);
  return g > 0 ? `${g} gün kaldı` : g === 0 ? "bugün" : `${-g} gün geçti`;
}

export function DurumAnahtari({ n, buyuk }: { n: Nokta; buyuk?: boolean }) {
  const { durumYap, ac } = useMatara();
  const sinif = `${s.anahtar} ${buyuk ? s.anahtarBuyuk : ""}`;
  // Görüşülecek / pasif: tek dokunuşla yanlış karar verilmesin, durum sorulur.
  if (!ikili(n.durum)) {
    return (
      <button type="button" className={`${sinif} ${n.durum === "gorusulecek" ? s.anahtarOrta : ""}`} onClick={() => ac({ t: "durum", noktaId: n.id })} aria-label={`${n.ad}: durumu belirle`} title="Durumu belirle">
        <i aria-hidden />
      </button>
    );
  }
  const acik = calisiyorMu(n.durum);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={acik}
      aria-label={`${n.ad} açık`}
      title={acik ? "Açık, dokununca kapanır" : "Kapalı, dokununca açılır"}
      className={`${sinif} ${acik ? s.anahtarAcik : ""}`}
      onClick={() => void durumYap([{ id: n.id, durum: acik ? "kapali" : acikDurum(n) }], `${n.ad} ${acik ? "kapatıldı" : "açıldı"}.`)}
    >
      <i aria-hidden />
    </button>
  );
}

/** Durum ve sezon tarihleri (nokta formunun tamamını açmadan). */
export function DurumFormu({ noktaId }: { noktaId: string }) {
  const { veri, bugun, ac, durumYap } = useMatara();
  const n = veri.noktalar.find((x) => x.id === noktaId);
  const [f, setF] = useState({ durum: (n?.durum || "gorusulecek") as Durum, kapanis: n?.kapanis || "", acilis: n?.acilis || "", tadim: n?.tadim || "" });
  if (!n) return null;
  const vadeliyeDoner = n.durum === "pesin" && f.durum === "acik";
  const tersTarih = !!f.kapanis && !!f.acilis && f.acilis < f.kapanis;

  function gonder(e: FormEvent) {
    e.preventDefault();
    if (tersTarih) return;
    const d: DurumDegisim = { id: n!.id, ...f };
    if (f.durum === "pesin") d.odeme = "pesin";
    else if (vadeliyeDoner) d.odeme = "vadeli";
    void durumYap([d], `${n!.ad}: ${DURUMLAR.find((x) => x.id === f.durum)?.kisa}.`);
    ac(null);
  }

  return (
    <Sayfa baslik={n.ad} kapat={() => ac(null)} alt={<><span /><button type="submit" form="f-durum" className={s.anaBtn} disabled={tersTarih}>Kaydet</button></>}>
      <form id="f-durum" className={s.form} onSubmit={gonder}>
        {/* label değil: yazıya dokununca tarayıcı ilk düğmeyi (Açık) seçmesin. */}
        <div className={`${s.alan} ${s.genis}`}>
          <span className={s.alanAd}>Durum</span>
          <Secenek deger={f.durum} degis={(durum) => setF((o) => ({ ...o, durum }))} secenekler={DURUMLAR.map((x) => ({ id: x.id, ad: x.kisa }))} />
          {vadeliyeDoner ? <span className={s.ipucu}>Ödeme şekli vadeliye döner ({n.vadeGun} gün).</span> : null}
        </div>
        <Alan etiket="Sezon kapanışı">
          <input type="date" className={s.girdi} value={f.kapanis} onChange={(e) => setF((o) => ({ ...o, kapanis: e.target.value }))} />
        </Alan>
        <Alan etiket="Sezon açılışı" ipucu={tersTarih ? "Açılış, kapanıştan önce olamaz." : f.acilis ? acilisYazi(f.acilis, bugun) : undefined}>
          <input type="date" className={s.girdi} value={f.acilis} onChange={(e) => setF((o) => ({ ...o, acilis: e.target.value }))} />
        </Alan>
        <Alan etiket="Tadım tarihi">
          <input type="date" className={s.girdi} value={f.tadim} onChange={(e) => setF((o) => ({ ...o, tadim: e.target.value }))} />
        </Alan>
      </form>
    </Sayfa>
  );
}

/** Nokta ayrıntısındaki sezon kartı. */
export function SezonKart({ n }: { n: Nokta }) {
  const { ac, bugun } = useMatara();
  const yazi = n.durum === "kapali"
    ? n.acilis ? `Açılış ${tarihYaz(n.acilis)} · ${acilisYazi(n.acilis, bugun)}` : "Açılış tarihi girilmemiş"
    : n.tadim && n.tadim >= bugun ? `Tadım ${tarihYaz(n.tadim)}` : n.durum === "pesin" ? "Sadece peşin çalışılıyor" : "";
  return (
    <div className={s.sezonKart}>
      <div>
        <b>{DURUMLAR.find((x) => x.id === n.durum)?.ad}</b>
        {yazi ? <span>{yazi}</span> : null}
      </div>
      <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "durum", noktaId: n.id })}>Tarihler</button>
      <DurumAnahtari n={n} buyuk />
    </div>
  );
}

/** Seçim modunda altta duran toplu işlem çubuğu. */
export function TopluCubuk({ secili, hepsiSecili, tumu, kapat }: { secili: Nokta[]; hepsiSecili: boolean; tumu: () => void; kapat: () => void }) {
  const { durumYap } = useMatara();
  const uygula = (ad: string, d: (n: Nokta) => Durum) => {
    const degisen = secili.map((n) => ({ id: n.id, durum: d(n) })).filter((x, i) => x.durum !== secili[i].durum);
    if (degisen.length) void durumYap(degisen, `${degisen.length} nokta ${ad}.`);
    kapat();
  };
  const bos = !secili.length;
  return (
    <div className={s.topluCubuk} role="toolbar" aria-label="Toplu işlem">
      <div className={s.topluUst}>
        <b aria-live="polite">{bos ? "Nokta seç" : `${secili.length} nokta seçildi`}</b>
        <button type="button" onClick={tumu}>{hepsiSecili ? "Seçimi kaldır" : "Tümünü seç"}</button>
        <button type="button" onClick={kapat} aria-label="Seçimden çık"><X size={19} /></button>
      </div>
      <div className={s.topluEylem}>
        <button type="button" disabled={bos} onClick={() => uygula("açıldı", acikDurum)}><i className={s.b_acik} /> Aç</button>
        <button type="button" disabled={bos} onClick={() => uygula("kapatıldı", () => "kapali")}><i className={s.b_kapali} /> Kapat</button>
        <button type="button" disabled={bos} onClick={() => uygula("görüşülecek yapıldı", () => "gorusulecek")}><i className={s.b_gorusulecek} /> Görüşülecek</button>
      </div>
    </div>
  );
}
