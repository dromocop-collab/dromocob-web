"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Banknote, Download, KeyRound, LogOut, Minus, NotebookPen, Plus, Printer, Receipt, ScrollText, Send, Store, Trash2, Wine } from "lucide-react";
import { DURUMLAR, URUN_TURLERI, YONTEMLER } from "@/lib/matara/tipler";
import type { Durum, Gorusme, Hareket, Kalem, Nokta, OdemeSekli, TahsilatYontemi, Urun } from "@/lib/matara/tipler";
import { Alan, Sayfa, Secenek, useMatara, type Panel } from "./baglam";
import { BOS_CARI, birimFiyat, evrakMi, gecerliTahsilat, gunEkle, sayiOku, tarihYaz, tl } from "./hesap";
import { acikSatislar, dagilimOnizle, makbuzMetni, paylas } from "./alacak";
import s from "./matara.module.css";

const yaziSayi = (n: number) => (n ? String(n).replace(".", ",") : "");

function NoktaSec({ deger, degis }: { deger: string; degis: (v: string) => void }) {
  const { veri } = useMatara();
  return (
    <select className={s.girdi} value={deger} onChange={(e) => degis(e.target.value)} required>
      <option value="">Nokta seçin…</option>
      {DURUMLAR.map((d) => {
        const liste = veri.noktalar.filter((n) => n.durum === d.id).sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
        return liste.length ? (
          <optgroup key={d.id} label={d.ad}>
            {liste.map((n) => (
              <option key={n.id} value={n.id}>
                {n.no}. {n.ad}
              </option>
            ))}
          </optgroup>
        ) : null;
      })}
    </select>
  );
}

function SilDugmesi({ onay, sil }: { onay: string; sil: () => void }) {
  return (
    <button type="button" className={s.silBtn} onClick={() => window.confirm(onay) && sil()}>
      <Trash2 size={16} /> Sil
    </button>
  );
}

function KaydetAlt({ form, sil, metin = "Kaydet" }: { form: string; sil?: ReactSil; metin?: string }) {
  const { mesgul } = useMatara();
  return (
    <>
      {sil ? <SilDugmesi onay={sil.onay} sil={sil.yap} /> : <span />}
      <button className={s.anaBtn} type="submit" form={form} disabled={mesgul}>
        {mesgul ? "Kaydediliyor…" : metin}
      </button>
    </>
  );
}
type ReactSil = { onay: string; yap: () => void };

// ── Nokta ──
export function NoktaFormu({ kayit }: { kayit?: Nokta }) {
  const { veri, kaydet, sil, ac, noktaAc } = useMatara();
  const [f, setF] = useState(() => ({
    ad: kayit?.ad || "",
    bolge: kayit?.bolge || "",
    durum: (kayit?.durum || "gorusulecek") as Durum,
    odeme: (kayit?.odeme || "vadeli") as OdemeSekli,
    vadeGun: String(kayit?.vadeGun ?? 30),
    iskonto: yaziSayi(kayit?.iskonto || 0),
    yetkili: kayit?.yetkili || "",
    telefon: kayit?.telefon || "",
    adres: kayit?.adres || "",
    kapanis: kayit?.kapanis || "",
    acilis: kayit?.acilis || "",
    tadim: kayit?.tadim || "",
    not: kayit?.not || "",
  }));
  const d = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((o) => ({ ...o, [k]: v }));
  const bolgeler = useMemo(() => Array.from(new Set(veri.noktalar.map((n) => n.bolge).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")), [veri.noktalar]);

  async function gonder(e: FormEvent) {
    e.preventDefault();
    const r = await kaydet<Nokta>("nokta", {
      ...kayit,
      ...f,
      vadeGun: sayiOku(f.vadeGun),
      iskonto: sayiOku(f.iskonto),
      odeme: f.durum === "pesin" ? "pesin" : f.odeme,
    });
    if (r) {
      ac(null);
      if (!kayit) noktaAc(r.id);
    }
  }

  return (
    <Sayfa
      baslik={kayit ? "Noktayı düzenle" : "Yeni nokta"}
      kapat={() => ac(null)}
      alt={<KaydetAlt form="f-nokta" sil={kayit ? { onay: `${kayit.ad} silinsin mi? Görüşme notları da silinir.`, yap: async () => { if (await sil("nokta", kayit.id)) { ac(null); noktaAc(null); } } } : undefined} />}
    >
      <form id="f-nokta" className={s.form} onSubmit={gonder}>
        <Alan etiket="İşletme adı" genis>
          <input className={s.girdi} value={f.ad} onChange={(e) => d("ad", e.target.value)} required placeholder="Örn. Yengeç Fethiye" />
        </Alan>
        <Alan etiket="Durum" genis>
          <Secenek deger={f.durum} degis={(v) => d("durum", v)} secenekler={DURUMLAR.map((x) => ({ id: x.id, ad: x.kisa }))} />
        </Alan>
        <Alan etiket="Bölge">
          <input className={s.girdi} value={f.bolge} onChange={(e) => d("bolge", e.target.value)} list="mt-bolgeler" placeholder="Fethiye, Datça…" />
          <datalist id="mt-bolgeler">{bolgeler.map((b) => <option key={b} value={b} />)}</datalist>
        </Alan>
        <Alan etiket="Yetkili">
          <input className={s.girdi} value={f.yetkili} onChange={(e) => d("yetkili", e.target.value)} placeholder="Ad Soyad" />
        </Alan>
        <Alan etiket="Telefon">
          <input className={s.girdi} value={f.telefon} onChange={(e) => d("telefon", e.target.value)} inputMode="tel" placeholder="05xx xxx xx xx" />
        </Alan>
        <Alan etiket="Ödeme şekli">
          <Secenek deger={f.durum === "pesin" ? "pesin" : f.odeme} degis={(v) => d("odeme", v)} secenekler={[{ id: "vadeli", ad: "Vadeli" }, { id: "pesin", ad: "Peşin" }]} kucuk />
        </Alan>
        <Alan etiket="Vade (gün)">
          <input className={s.girdi} value={f.vadeGun} onChange={(e) => d("vadeGun", e.target.value)} inputMode="numeric" />
        </Alan>
        <Alan etiket="Varsayılan iskonto (%)">
          <input className={s.girdi} value={f.iskonto} onChange={(e) => d("iskonto", e.target.value)} inputMode="decimal" placeholder="0" />
        </Alan>
        <Alan etiket="Adres" genis>
          <input className={s.girdi} value={f.adres} onChange={(e) => d("adres", e.target.value)} />
        </Alan>
        <Alan etiket="Sezon kapanışı">
          <input type="date" className={s.girdi} value={f.kapanis} onChange={(e) => d("kapanis", e.target.value)} />
        </Alan>
        <Alan etiket="Sezon açılışı">
          <input type="date" className={s.girdi} value={f.acilis} onChange={(e) => d("acilis", e.target.value)} />
        </Alan>
        <Alan etiket="Tadım tarihi">
          <input type="date" className={s.girdi} value={f.tadim} onChange={(e) => d("tadim", e.target.value)} />
        </Alan>
        <Alan etiket="Not" genis>
          <textarea className={s.girdi} rows={3} value={f.not} onChange={(e) => d("not", e.target.value)} />
        </Alan>
      </form>
    </Sayfa>
  );
}

// ── Satış ──
type Satir = Kalem & { anahtar: string };

export function SatisFormu({ kayit, noktaId }: { kayit?: Hareket; noktaId?: string }) {
  const { veri, cari, bugun, kaydet, sil, ac } = useMatara();
  const [nId, setNId] = useState(kayit?.noktaId || noktaId || "");
  const nokta = veri.noktalar.find((n) => n.id === nId);
  const [tarih, setTarih] = useState(kayit?.tarih || bugun);
  const [vade, setVade] = useState(kayit?.vade || "");
  const [vadeElle, setVadeElle] = useState(!!kayit);
  const [iskonto, setIskonto] = useState(yaziSayi(kayit?.iskonto ?? nokta?.iskonto ?? 0));
  const [belgeNo, setBelgeNo] = useState(kayit?.belgeNo || "");
  const [not, setNot] = useState(kayit?.not || "");
  const [mod, setMod] = useState<"kalem" | "tutar">(kayit && !kayit.kalemler.length ? "tutar" : veri.urunler.some((u) => u.aktif) ? "kalem" : "tutar");
  const [tutar, setTutar] = useState(kayit && !kayit.kalemler.length ? yaziSayi(kayit.tutar) : "");
  const [satirlar, setSatirlar] = useState<Satir[]>(() => (kayit?.kalemler || []).map((k, i) => ({ ...k, anahtar: `k${i}` })));
  const [pesinTahsil, setPesinTahsil] = useState(false);

  const urunler = veri.urunler.filter((u) => u.aktif || satirlar.some((r) => r.urunId === u.id)).sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  const vadeHesap = vadeElle ? vade : nokta ? gunEkle(tarih, nokta.odeme === "pesin" || nokta.durum === "pesin" ? 0 : nokta.vadeGun) : "";
  const brut = mod === "kalem" ? satirlar.reduce((t, r) => t + r.adet * r.fiyat, 0) : sayiOku(tutar);
  const net = mod === "kalem" ? Math.round(brut * (1 - sayiOku(iskonto) / 100) * 100) / 100 : brut;
  const pesinNokta = nokta?.odeme === "pesin" || nokta?.durum === "pesin";

  function noktaDegis(id: string) {
    setNId(id);
    const n = veri.noktalar.find((x) => x.id === id);
    if (!kayit) setIskonto(yaziSayi(n?.iskonto || 0));
    if (n) setSatirlar((l) => l.map((r) => (r.urunId ? { ...r, fiyat: birimFiyat(n, r.urunId, veri.urunler.find((u) => u.id === r.urunId)?.fiyat || r.fiyat) } : r)));
  }
  function adet(u: Urun, fark: number) {
    setSatirlar((l) => {
      const var_ = l.find((r) => r.urunId === u.id);
      if (!var_) return fark > 0 ? [...l, { anahtar: u.id, urunId: u.id, ad: u.ad, adet: fark, fiyat: birimFiyat(nokta, u.id, u.fiyat) }] : l;
      return l.map((r) => (r.urunId === u.id ? { ...r, adet: Math.max(0, r.adet + fark) } : r)).filter((r) => r.adet > 0);
    });
  }
  const satirDegis = (anahtar: string, alan: "adet" | "fiyat" | "ad", v: string) =>
    setSatirlar((l) => l.map((r) => (r.anahtar === anahtar ? { ...r, [alan]: alan === "ad" ? v : sayiOku(v) } : r)));

  async function gonder(e: FormEvent) {
    e.preventDefault();
    if (!nId) return;
    if (net <= 0) return window.alert("Satış tutarı sıfır olamaz.");
    const r = await kaydet<Hareket>("hareket", {
      ...(kayit ? { id: kayit.id } : {}),
      tip: "satis",
      noktaId: nId,
      tarih,
      vade: vadeHesap,
      iskonto: mod === "kalem" ? sayiOku(iskonto) : 0,
      kalemler: mod === "kalem" ? satirlar.map(({ urunId, ad, adet, fiyat }) => ({ urunId, ad, adet, fiyat })) : [],
      tutar: net,
      belgeNo,
      not,
    });
    if (!r) return;
    if (pesinTahsil && !kayit) await kaydet("hareket", { tip: "tahsilat", noktaId: nId, tarih, tutar: r.tutar, yontem: "nakit", not: "Satışla birlikte peşin alındı" });
    ac(null);
  }

  const bakiye = cari.get(nId)?.bakiye || 0;
  return (
    <Sayfa
      baslik={kayit ? "Satışı düzenle" : "Satış / sevkiyat"}
      kapat={() => ac(null)}
      alt={
        <>
          <div className={s.altToplam}>
            <span>Toplam</span>
            <b>{tl(net)}</b>
          </div>
          <KaydetAlt form="f-satis" sil={kayit ? { onay: "Bu satış silinsin mi?", yap: async () => { if (await sil("hareket", kayit.id)) ac(null); } } : undefined} />
        </>
      }
    >
      <form id="f-satis" className={s.form} onSubmit={gonder}>
        <Alan etiket="Nokta" genis ipucu={nId ? `Güncel bakiye: ${tl(bakiye)}${pesinNokta ? " · Peşin çalışılan nokta" : ""}` : undefined}>
          <NoktaSec deger={nId} degis={noktaDegis} />
        </Alan>
        <Alan etiket="Tarih">
          <input type="date" className={s.girdi} value={tarih} onChange={(e) => setTarih(e.target.value)} required />
        </Alan>
        <Alan etiket="Vade" ipucu={!vadeElle && nokta ? `${nokta.odeme === "pesin" || nokta.durum === "pesin" ? "Peşin" : `${nokta.vadeGun} gün`} (noktanın ayarı)` : undefined}>
          <input type="date" className={s.girdi} value={vadeHesap} onChange={(e) => { setVadeElle(true); setVade(e.target.value); }} />
        </Alan>
        <Alan etiket="Giriş şekli" genis>
          <Secenek deger={mod} degis={setMod} secenekler={[{ id: "kalem", ad: "Ürün ürün" }, { id: "tutar", ad: "Yalnız tutar" }]} kucuk />
        </Alan>

        {mod === "kalem" ? (
          <div className={`${s.genis} ${s.kalemler}`}>
            {urunler.length === 0 ? (
              <p className={s.bosNot}>
                Henüz ürün yok. <button type="button" className={s.metinBtn} onClick={() => ac({ t: "urun" })}>Ürün ekleyin</button> ya da &quot;Yalnız tutar&quot;ı seçin.
              </p>
            ) : null}
            {urunler.map((u) => {
              const r = satirlar.find((x) => x.urunId === u.id);
              return (
                <div key={u.id} className={`${s.kalem} ${r ? s.kalemSecili : ""}`}>
                  <div className={s.kalemAd}>
                    <b>{u.ad}</b>
                    <span>
                      {[u.tur, u.hacim ? `${u.hacim} cl` : ""].filter(Boolean).join(" · ")}
                      {nokta?.ozelFiyat?.[u.id] ? " · özel fiyat" : ""}
                    </span>
                  </div>
                  {r ? (
                    <input className={`${s.girdi} ${s.fiyatGirdi}`} inputMode="decimal" aria-label={`${u.ad} birim fiyat`} value={yaziSayi(r.fiyat)} onChange={(e) => satirDegis(r.anahtar, "fiyat", e.target.value)} />
                  ) : (
                    <span className={s.kalemFiyat}>{tl(birimFiyat(nokta, u.id, u.fiyat))}</span>
                  )}
                  <div className={s.adim}>
                    <button type="button" onClick={() => adet(u, -1)} aria-label="Azalt" disabled={!r}><Minus size={16} /></button>
                    <input inputMode="numeric" aria-label={`${u.ad} adet`} value={r ? r.adet : 0} onChange={(e) => (r ? satirDegis(r.anahtar, "adet", e.target.value) : adet(u, sayiOku(e.target.value)))} />
                    <button type="button" onClick={() => adet(u, 1)} aria-label="Artır"><Plus size={16} /></button>
                  </div>
                </div>
              );
            })}
            {satirlar.filter((r) => !r.urunId).map((r) => (
              <div key={r.anahtar} className={`${s.kalem} ${s.kalemSecili}`}>
                <input className={s.girdi} value={r.ad} placeholder="Kalem adı" aria-label="Kalem adı" onChange={(e) => satirDegis(r.anahtar, "ad", e.target.value)} />
                <input className={`${s.girdi} ${s.fiyatGirdi}`} inputMode="decimal" placeholder="Fiyat" aria-label="Birim fiyat" value={yaziSayi(r.fiyat)} onChange={(e) => satirDegis(r.anahtar, "fiyat", e.target.value)} />
                <div className={s.adim}>
                  <button type="button" aria-label="Azalt" onClick={() => setSatirlar((l) => l.map((x) => (x.anahtar === r.anahtar ? { ...x, adet: x.adet - 1 } : x)).filter((x) => x.adet > 0))}><Minus size={16} /></button>
                  <input inputMode="numeric" aria-label="Adet" value={r.adet} onChange={(e) => satirDegis(r.anahtar, "adet", e.target.value)} />
                  <button type="button" aria-label="Artır" onClick={() => setSatirlar((l) => l.map((x) => (x.anahtar === r.anahtar ? { ...x, adet: x.adet + 1 } : x)))}><Plus size={16} /></button>
                </div>
              </div>
            ))}
            <button type="button" className={s.metinBtn} onClick={() => setSatirlar((l) => [...l, { anahtar: `s${Date.now()}`, urunId: "", ad: "", adet: 1, fiyat: 0 }])}>
              <Plus size={15} /> Listede olmayan kalem
            </button>
            <div className={s.kalemOzet}>
              <span>Ara toplam {tl(brut)}</span>
              <label className={s.satirAlan}>
                İskonto %
                <input className={`${s.girdi} ${s.kisaGirdi}`} inputMode="decimal" value={iskonto} onChange={(e) => setIskonto(e.target.value)} />
              </label>
            </div>
          </div>
        ) : (
          <Alan etiket="Tutar (₺)" genis>
            <input className={`${s.girdi} ${s.buyukGirdi}`} inputMode="decimal" value={tutar} onChange={(e) => setTutar(e.target.value)} placeholder="0" required />
          </Alan>
        )}

        <Alan etiket="Fatura / irsaliye no">
          <input className={s.girdi} value={belgeNo} onChange={(e) => setBelgeNo(e.target.value)} />
        </Alan>
        <Alan etiket="Not">
          <input className={s.girdi} value={not} onChange={(e) => setNot(e.target.value)} />
        </Alan>
        {!kayit ? (
          <label className={`${s.kutucuk} ${s.genis}`}>
            <input type="checkbox" checked={pesinTahsil} onChange={(e) => setPesinTahsil(e.target.checked)} />
            Ödemesi şimdi nakit alındı (tahsilatı da kaydet)
          </label>
        ) : null}
      </form>
    </Sayfa>
  );
}

// ── Tahsilat ──
export function TahsilatFormu({ kayit, noktaId, tutar: ilkTutar }: { kayit?: Hareket; noktaId?: string; tutar?: number }) {
  const { veri, cari, bugun, kaydet, sil, ac, mesaj, yazdir } = useMatara();
  const [nId, setNId] = useState(kayit?.noktaId || noktaId || "");
  const [tarih, setTarih] = useState(kayit?.tarih || bugun);
  const [tutar, setTutar] = useState(yaziSayi(kayit?.tutar || ilkTutar || 0));
  const [yontem, setYontem] = useState<TahsilatYontemi>((kayit?.yontem || "nakit") as TahsilatYontemi);
  const [cekVade, setCekVade] = useState(kayit?.cekVade || "");
  const [belgeNo, setBelgeNo] = useState(kayit?.belgeNo || "");
  const [not, setNot] = useState(kayit?.not || "");
  const c = cari.get(nId) || BOS_CARI;
  const n = veri.noktalar.find((x) => x.id === nId);
  // Düzenlenen kayıt bakiyeden zaten düşülmüş olabilir: onu geri ekleyerek "alınabilecek" tutarı bul.
  const bakiye = Math.round((c.bakiye + (kayit && kayit.noktaId === nId && gecerliTahsilat(kayit) ? kayit.tutar : 0)) * 100) / 100;
  const acik = useMemo(() => (nId && !kayit ? acikSatislar(veri, c, nId) : []), [veri, c, nId, kayit]);
  const geciken = Math.round(acik.filter((a) => (a.h.vade || a.h.tarih) < bugun).reduce((t, a) => t + a.kalan, 0) * 100) / 100;
  const sayi = sayiOku(tutar);
  const onizleme = useMemo(() => (acik.length && sayi > 0 ? dagilimOnizle(acik, sayi) : null), [acik, sayi]);
  const gercekPay = kayit ? c.dagilim.get(kayit.id) || [] : [];
  const evrak = yontem === "cek" || yontem === "senet";

  async function gonder(e: FormEvent) {
    e.preventDefault();
    if (!nId) return;
    if (sayi <= 0) return window.alert("Tutarı yazın.");
    if (evrak && !cekVade) return window.alert(`${yontem === "cek" ? "Çek" : "Senet"} vadesini girin.`);
    // Kayıt tümüyle yeniden yazılır: evrak durumu (ciro, tahsil, karşılıksız) korunmalı.
    const evrakAlan = evrak && kayit ? { evrakDurum: kayit.evrakDurum || "", evrakTarih: kayit.evrakTarih || "", ciroKime: kayit.ciroKime || "" } : {};
    const r = await kaydet<Hareket>("hareket", { ...(kayit ? { id: kayit.id } : {}), tip: "tahsilat", noktaId: nId, tarih, tutar: sayi, yontem, cekVade: evrak ? cekVade : "", belgeNo, not, ...evrakAlan });
    if (!r) return;
    ac(null);
    mesaj(kayit ? "Tahsilat güncellendi." : `${tl(sayi)} tahsilat kaydedildi.`, false, { ad: "Makbuz", fn: () => yazdir({ t: "makbuz", id: r.id }) });
  }

  const cip = (ad: string, deger: number) =>
    deger > 0 ? (
      <button key={ad} type="button" className={`${s.cip} ${Math.abs(sayi - deger) < 0.005 ? s.cipSecili : ""}`} onClick={() => setTutar(yaziSayi(deger))}>
        {ad} <b>{tl(deger)}</b>
      </button>
    ) : null;

  return (
    <Sayfa
      baslik={kayit ? "Tahsilatı düzenle" : "Tahsilat al"}
      kapat={() => ac(null)}
      alt={<KaydetAlt form="f-tahsilat" metin="Tahsilatı kaydet" sil={kayit ? { onay: "Bu tahsilat silinsin mi?", yap: async () => { if (await sil("hareket", kayit.id)) ac(null); } } : undefined} />}
    >
      <form id="f-tahsilat" className={s.form} onSubmit={gonder}>
        <Alan etiket="Nokta" genis>
          <NoktaSec deger={nId} degis={setNId} />
        </Alan>
        {nId ? (
          <div className={`${s.genis} ${s.bakiyeSerit}`}>
            <span>Bakiye <b>{tl(bakiye)}</b></span>
            {c.geciken > 0 ? <span className={s.kirmizi}>Vadesi geçen {tl(c.geciken)}</span> : null}
          </div>
        ) : null}
        {!kayit && bakiye > 0 ? (
          <div className={`${s.genis} ${s.cipler}`}>
            {cip("Tamamı", bakiye)}
            {geciken > 0 && geciken < bakiye ? cip("Vadesi geçen", geciken) : null}
            {acik.length > 1 ? cip("En eski satış", acik[0].kalan) : null}
          </div>
        ) : null}
        <Alan etiket="Tutar (₺)" genis>
          <input className={`${s.girdi} ${s.buyukGirdi}`} inputMode="decimal" value={tutar} onChange={(e) => setTutar(e.target.value)} placeholder="0" required />
        </Alan>
        {onizleme ? (
          <div className={`${s.genis} ${s.dusum}`} aria-live="polite">
            <small>Bu tahsilat şu satışlara düşer</small>
            <ul>
              {onizleme.sonuc.map((d) => (
                <li key={d.h.id}>
                  <span>{tarihYaz(d.h.tarih)} satışı{d.h.belgeNo ? ` · ${d.h.belgeNo}` : ""}{d.kapanir ? <em className={s.yesil}> kapanır</em> : <em> {tl(d.kalan - d.dusen)} kalır</em>}</span>
                  <b>{tl(d.dusen)}</b>
                </li>
              ))}
              {onizleme.avans > 0 ? <li><span>Bakiyeden fazla: <em>avans olarak kalır</em></span><b>{tl(onizleme.avans)}</b></li> : null}
            </ul>
          </div>
        ) : null}
        {kayit && gercekPay.length ? (
          <div className={`${s.genis} ${s.dusum}`}>
            <small>Kapattığı satışlar</small>
            <ul>
              {gercekPay.map((p) => {
                const sh = veri.hareketler.find((x) => x.id === p.satisId);
                return <li key={p.satisId}><span>{sh ? `${tarihYaz(sh.tarih)} satışı${sh.belgeNo ? ` · ${sh.belgeNo}` : ""}` : "Satış"}</span><b>{tl(p.tutar)}</b></li>;
              })}
            </ul>
          </div>
        ) : null}
        <Alan etiket="Ödeme yöntemi" genis>
          <Secenek deger={yontem} degis={setYontem} secenekler={YONTEMLER} kucuk />
        </Alan>
        <Alan etiket="Tarih">
          <input type="date" className={s.girdi} value={tarih} onChange={(e) => setTarih(e.target.value)} required />
        </Alan>
        {evrak ? (
          <Alan etiket={yontem === "cek" ? "Çek vadesi" : "Senet vadesi"}>
            <input type="date" className={s.girdi} value={cekVade} onChange={(e) => setCekVade(e.target.value)} required />
          </Alan>
        ) : null}
        <Alan etiket={yontem === "cek" ? "Çek no / banka" : "Dekont / makbuz no"}>
          <input className={s.girdi} value={belgeNo} onChange={(e) => setBelgeNo(e.target.value)} />
        </Alan>
        <Alan etiket="Not" genis>
          <input className={s.girdi} value={not} onChange={(e) => setNot(e.target.value)} />
        </Alan>
        {kayit ? (
          <div className={`${s.genis} ${s.dugmeSira}`}>
            <button type="button" className={s.ikinciBtn} onClick={() => yazdir({ t: "makbuz", id: kayit.id })}><Printer size={16} /> Makbuz yazdır</button>
            <button type="button" className={s.ikinciBtn} onClick={() => paylas(makbuzMetni(kayit, n, c), n?.telefon)}><Send size={16} /> Makbuzu gönder</button>
            {evrakMi(kayit) ? <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "evrak", kayit })}><ScrollText size={16} /> Evrak durumu</button> : null}
          </div>
        ) : null}
      </form>
    </Sayfa>
  );
}

export function GorusmeFormu({ kayit, noktaId }: { kayit?: Gorusme; noktaId?: string }) {
  const { veri, bugun, kaydet, sil, ac } = useMatara();
  const [nId, setNId] = useState(kayit?.noktaId || noktaId || "");
  const [tarih, setTarih] = useState(kayit?.tarih || bugun);
  const [metin, setMetin] = useState(kayit?.metin || "");
  const [sonraki, setSonraki] = useState(kayit?.sonraki || "");
  const [tamam, setTamam] = useState(kayit?.tamam || false);
  const nokta = veri.noktalar.find((n) => n.id === nId);
  const [durum, setDurum] = useState<Durum | "">("");

  async function gonder(e: FormEvent) {
    e.preventDefault();
    if (!nId || !metin.trim()) return;
    const r = await kaydet("gorusme", { ...(kayit ? { id: kayit.id } : {}), noktaId: nId, tarih, metin, sonraki, tamam });
    if (r && durum && nokta && durum !== nokta.durum) await kaydet("nokta", { ...nokta, durum });
    if (r) ac(null);
  }

  return (
    <Sayfa
      baslik={kayit ? "Görüşme notu" : "Görüşme / ziyaret notu"}
      kapat={() => ac(null)}
      alt={<KaydetAlt form="f-gorusme" sil={kayit ? { onay: "Bu not silinsin mi?", yap: async () => { if (await sil("gorusme", kayit.id)) ac(null); } } : undefined} />}
    >
      <form id="f-gorusme" className={s.form} onSubmit={gonder}>
        <Alan etiket="Nokta" genis>
          <NoktaSec deger={nId} degis={setNId} />
        </Alan>
        <Alan etiket="Ne konuşuldu?" genis>
          <textarea className={s.girdi} rows={4} value={metin} onChange={(e) => setMetin(e.target.value)} required placeholder="Örn. Yeni sezon şarap listesini istedi, şubatta tadım." />
        </Alan>
        <Alan etiket="Tarih">
          <input type="date" className={s.girdi} value={tarih} onChange={(e) => setTarih(e.target.value)} />
        </Alan>
        <Alan etiket="Sonraki adım" ipucu="Ajandaya düşer">
          <input type="date" className={s.girdi} value={sonraki} onChange={(e) => setSonraki(e.target.value)} />
        </Alan>
        {nokta && !kayit ? (
          <Alan etiket={`Durumu güncelle (şu an: ${DURUMLAR.find((x) => x.id === nokta.durum)?.kisa})`} genis>
            <Secenek deger={durum || nokta.durum} degis={setDurum} secenekler={DURUMLAR.map((x) => ({ id: x.id, ad: x.kisa }))} kucuk />
          </Alan>
        ) : null}
        {kayit && kayit.sonraki ? (
          <label className={`${s.kutucuk} ${s.genis}`}>
            <input type="checkbox" checked={tamam} onChange={(e) => setTamam(e.target.checked)} /> Sonraki adım yapıldı
          </label>
        ) : null}
      </form>
    </Sayfa>
  );
}

// ── Ürün ──
export function UrunFormu({ kayit }: { kayit?: Urun }) {
  const { kaydet, sil, ac, veri } = useMatara();
  const [ad, setAd] = useState(kayit?.ad || "");
  const [tur, setTur] = useState(kayit?.tur || "Kırmızı");
  const [hacim, setHacim] = useState(String(kayit?.hacim ?? 75));
  const [fiyat, setFiyat] = useState(yaziSayi(kayit?.fiyat || 0));
  const [aktif, setAktif] = useState(kayit?.aktif ?? true);
  const [not, setNot] = useState(kayit?.not || "");
  const kullanildi = kayit ? veri.hareketler.some((h) => h.kalemler.some((k) => k.urunId === kayit.id)) : false;

  async function gonder(e: FormEvent) {
    e.preventDefault();
    const r = await kaydet("urun", { ...(kayit ? { id: kayit.id } : {}), ad, tur, hacim: sayiOku(hacim), fiyat: sayiOku(fiyat), aktif, not, stok: null });
    if (r) ac(null);
  }

  return (
    <Sayfa
      baslik={kayit ? "Ürünü düzenle" : "Yeni ürün"}
      kapat={() => ac(null)}
      alt={<KaydetAlt form="f-urun" sil={kayit && !kullanildi ? { onay: `${kayit.ad} silinsin mi?`, yap: async () => { if (await sil("urun", kayit.id)) ac(null); } } : undefined} />}
    >
      <form id="f-urun" className={s.form} onSubmit={gonder}>
        <Alan etiket="Ürün adı" genis>
          <input className={s.girdi} value={ad} onChange={(e) => setAd(e.target.value)} required placeholder="Örn. Matara Kalecik Karası 2024" />
        </Alan>
        <Alan etiket="Tür" genis>
          <Secenek deger={tur} degis={setTur} secenekler={URUN_TURLERI.map((t) => ({ id: t, ad: t }))} kucuk />
        </Alan>
        <Alan etiket="Liste fiyatı (₺, şişe)">
          <input className={`${s.girdi} ${s.buyukGirdi}`} inputMode="decimal" value={fiyat} onChange={(e) => setFiyat(e.target.value)} required />
        </Alan>
        <Alan etiket="Hacim (cl)">
          <input className={s.girdi} inputMode="numeric" value={hacim} onChange={(e) => setHacim(e.target.value)} />
        </Alan>
        <Alan etiket="Not" genis>
          <input className={s.girdi} value={not} onChange={(e) => setNot(e.target.value)} placeholder="Bağ, yıl, öne çıkan özellik…" />
        </Alan>
        <label className={`${s.kutucuk} ${s.genis}`}>
          <input type="checkbox" checked={aktif} onChange={(e) => setAktif(e.target.checked)} /> Satışta (kapalıysa satış ekranında görünmez)
        </label>
        {kullanildi ? <p className={`${s.ipucu} ${s.genis}`}>Bu ürün satışlarda geçtiği için silinemez; satıştan kaldırmak için işareti kaldırın.</p> : null}
      </form>
    </Sayfa>
  );
}

// ── Hızlı ekle ──
export function HizliMenu() {
  const { ac } = useMatara();
  const ogeler = [
    { ad: "Satış / sevkiyat", alt: "Ürün ürün ya da toplam tutar", ikon: <Receipt size={22} />, p: { t: "satis" } as Panel },
    { ad: "Tahsilat al", alt: "Nakit, havale, kart, çek", ikon: <Banknote size={22} />, p: { t: "tahsilat" } as Panel },
    { ad: "Görüşme notu", alt: "Ziyaret, telefon, sonraki adım", ikon: <NotebookPen size={22} />, p: { t: "gorusme" } as Panel },
    { ad: "Yeni nokta", alt: "Müşteri / satış noktası", ikon: <Store size={22} />, p: { t: "nokta" } as Panel },
    { ad: "Yeni ürün", alt: "Şarap ve fiyatı", ikon: <Wine size={22} />, p: { t: "urun" } as Panel },
  ];
  return (
    <Sayfa baslik="Ne eklemek istiyorsun?" kapat={() => ac(null)}>
      <div className={s.hizliListe}>
        {ogeler.map((o) => (
          <button key={o.ad} type="button" className={s.hizliOge} onClick={() => ac(o.p)}>
            <span className={s.hizliIkon}>{o.ikon}</span>
            <span>
              <b>{o.ad}</b>
              <small>{o.alt}</small>
            </span>
          </button>
        ))}
      </div>
    </Sayfa>
  );
}

// ── Ayarlar ──
export function Ayarlar({ cikis, yazdir, csv }: { cikis: () => void; yazdir: (t: "rapor" | "alacak" | "fiyat") => void; csv: (t: "nokta" | "hareket" | "alacak") => void }) {
  const { ac } = useMatara();
  const satir = (ikon: ReactNode, ad: string, alt: string, fn: () => void) => (
    <button type="button" className={s.hizliOge} onClick={fn}>
      <span className={s.hizliIkon}>{ikon}</span>
      <span>
        <b>{ad}</b>
        <small>{alt}</small>
      </span>
    </button>
  );
  return (
    <Sayfa baslik="Raporlar ve ayarlar" kapat={() => ac(null)}>
      <div className={s.hizliListe}>
        <h3 className={s.listeBaslik}>Yazdır / PDF</h3>
        {satir(<Printer size={20} />, "Noktalar: sezon durumu", "Duruma göre gruplu liste, notlar ve bakiyeler", () => yazdir("rapor"))}
        {satir(<Printer size={20} />, "Alacak yaşlandırma", "Bakiyesi olan noktalar, gün dilimleri ve risk", () => yazdir("alacak"))}
        {satir(<Printer size={20} />, "Fiyat listesi", "Satıştaki ürünler ve liste fiyatları", () => yazdir("fiyat"))}
        <h3 className={s.listeBaslik}>Excel (CSV)</h3>
        {satir(<Download size={20} />, "Noktalar", "Bilgiler, durum, bakiye", () => csv("nokta"))}
        {satir(<Download size={20} />, "Satış ve tahsilatlar", "Tüm hareketler", () => csv("hareket"))}
        {satir(<Download size={20} />, "Alacak yaşlandırma", "Nokta başına gün dilimleri ve risk", () => csv("alacak"))}
        <h3 className={s.listeBaslik}>Hesap</h3>
        {satir(<KeyRound size={20} />, "Şifreyi değiştir", "Diğer cihazlardaki oturumlar kapanır", () => ac({ t: "sifre" }))}
        {satir(<LogOut size={20} />, "Çıkış yap", "Bu cihazda oturumu kapat", cikis)}
      </div>
    </Sayfa>
  );
}

export function SifreFormu() {
  const { ac, mesaj } = useMatara();
  const [eski, setEski] = useState("");
  const [yeni, setYeni] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [bekle, setBekle] = useState(false);
  async function gonder(e: FormEvent) {
    e.preventDefault();
    if (yeni !== tekrar) return mesaj("Yeni şifreler aynı değil.", true);
    setBekle(true);
    const r = await fetch("/api/matara/islem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ islem: "sifre", eski, yeni }) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; hata?: string };
    setBekle(false);
    if (j.ok) {
      mesaj("Şifre değişti.");
      ac(null);
    } else mesaj(j.hata || "Değiştirilemedi.", true);
  }
  return (
    <Sayfa baslik="Şifreyi değiştir" kapat={() => ac(null)} alt={<><span /><button className={s.anaBtn} form="f-sifre" disabled={bekle}>{bekle ? "Değiştiriliyor…" : "Değiştir"}</button></>}>
      <form id="f-sifre" className={s.form} onSubmit={gonder}>
        <Alan etiket="Mevcut şifre" genis>
          <input type="password" className={s.girdi} value={eski} onChange={(e) => setEski(e.target.value)} autoComplete="current-password" required />
        </Alan>
        <Alan etiket="Yeni şifre" ipucu="En az 8 karakter" genis>
          <input type="password" className={s.girdi} value={yeni} onChange={(e) => setYeni(e.target.value)} autoComplete="new-password" minLength={8} required />
        </Alan>
        <Alan etiket="Yeni şifre (tekrar)" genis>
          <input type="password" className={s.girdi} value={tekrar} onChange={(e) => setTekrar(e.target.value)} autoComplete="new-password" required />
        </Alan>
      </form>
    </Sayfa>
  );
}
