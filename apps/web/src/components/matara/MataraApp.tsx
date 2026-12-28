"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeftRight, CalendarDays, HandCoins, LayoutDashboard, Lock, Plus, RefreshCw, Settings, Store, Wine } from "lucide-react";
import { EVRAK_DURUMLARI, YONTEMLER } from "@/lib/matara/tipler";
import type { Durum, DurumDegisim, Tur, Veri } from "@/lib/matara/tipler";
import { MataraCtx, type Ctx, type Eylem, type Panel, type Yazdir } from "./baglam";
import { Ajanda, Hareketler, NoktaDetay, Noktalar, Ozet, Urunler, durumAd, type Git } from "./ekranlar";
import { ACILDI_OLAY, bakimBildir } from "./bakim";
import { DurumFormu } from "./durum";
import { Alacak, EkstreFormu, EvrakFormu, type AlacakGorunum } from "./alacakEkran";
import { YazdirmaSayfasi } from "./yazdir";
import { Ayarlar, GorusmeFormu, HizliMenu, NoktaFormu, SatisFormu, SifreFormu, TahsilatFormu, UrunFormu } from "./formlar";
import { MahzenDesen } from "./desen";
import { azHareketMi } from "./hareket";
import { BOS_CARI, RISK_AD, ayAdi, bugunISO, cariHesapla, csvIndir, evrakMi } from "./hesap";
import s from "./matara.module.css";

type Sekme = "ozet" | "noktalar" | "alacak" | "hareketler" | "ajanda" | "urunler";

const SEKMELER: { id: Sekme; ad: string; ikon: typeof Store }[] = [
  { id: "ozet", ad: "Özet", ikon: LayoutDashboard },
  { id: "noktalar", ad: "Noktalar", ikon: Store },
  { id: "alacak", ad: "Alacak", ikon: HandCoins },
  { id: "hareketler", ad: "Hesap", ikon: ArrowLeftRight },
  { id: "ajanda", ad: "Ajanda", ikon: CalendarDays },
  { id: "urunler", ad: "Ürünler", ikon: Wine },
];
const BASLIK: Record<Sekme, string> = { ozet: "Özet", noktalar: "Noktalar", alacak: "Alacak ve tahsilat", hareketler: "Satış ve tahsilat", ajanda: "Ajanda", urunler: "Ürünler ve fiyatlar" };

function Giris({ tamam }: { tamam: () => void }) {
  const [sifre, setSifre] = useState("");
  const [hatirla, setHatirla] = useState(true);
  const [hata, setHata] = useState("");
  const [bekle, setBekle] = useState(false);
  async function gonder(e: FormEvent) {
    e.preventDefault();
    setBekle(true);
    setHata("");
    const r = await fetch("/api/matara/giris", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sifre, hatirla }) }).catch(() => null);
    const j = r ? ((await r.json().catch(() => ({}))) as { ok?: boolean; hata?: string; bakim?: string }) : { hata: "Bağlantı yok.", bakim: undefined };
    if (j.bakim) bakimBildir(j.bakim);
    setBekle(false);
    if (j.ok) tamam();
    else {
      setHata(j.hata || "Giriş yapılamadı.");
      setSifre("");
    }
  }
  return (
    <main className={s.giris}>
      <MahzenDesen className={s.girisDesen} />
      <form className={s.girisKart} onSubmit={gonder}>
        <div className={`${s.marka} ${s.girisMarka}`}>
          <span className={s.markaIkon}><Wine size={26} /></span>
          <div>
            <b>Matara Wine Cellar</b>
            <span>Saha defteri</span>
          </div>
        </div>
        <h1>Noktalar, satışlar ve tahsilatlar tek yerde.</h1>
        <label className={s.alan}>
          <span className={s.alanAd}>Şifre</span>
          <input className={`${s.girdi} ${s.buyukGirdi}`} type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} autoComplete="current-password" autoFocus required />
        </label>
        <label className={s.kutucuk}>
          <input type="checkbox" checked={hatirla} onChange={(e) => setHatirla(e.target.checked)} /> Bu cihazda 30 gün açık kalsın
        </label>
        {hata ? <p className={s.hataYazi} role="alert">{hata}</p> : null}
        <button className={s.anaBtn} disabled={bekle}>
          <Lock size={17} /> {bekle ? "Kontrol ediliyor…" : "Giriş yap"}
        </button>
      </form>
    </main>
  );
}

/** İlk yüklemede uygulamanın iskeleti: düzen hemen belirir, veri gelince yerine oturur. */
function Iskelet() {
  return (
    <div className={`${s.kabuk} ${s.iskelet}`} aria-busy="true" aria-label="Yükleniyor">
      <div className={s.ana}>
        <header className={s.ust}>
          <div className={s.iskSatirlar}>
            <i className={s.isk} style={{ width: 150, height: 12 }} />
            <i className={s.isk} style={{ width: 96, height: 24 }} />
          </div>
        </header>
        <main className={s.icerik}>
          <div className={s.ekran}>
            <div className={s.kpiIzgara}>
              <i className={`${s.isk} ${s.iskAna}`} />
              {[0, 1, 2, 3].map((i) => <i key={i} className={`${s.isk} ${s.iskKpi}`} />)}
            </div>
            <i className={`${s.isk} ${s.iskKart}`} />
            <i className={`${s.isk} ${s.iskKart}`} />
          </div>
        </main>
      </div>
      <nav className={s.altNav} aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={s.iskNav}><i className={s.isk} /><i className={s.isk} /></span>)}
      </nav>
    </div>
  );
}

export default function MataraApp() {
  const [oturum, setOturum] = useState<boolean | null>(null);
  const [veri, setVeri] = useState<Veri | null>(null);
  const [hata, setHata] = useState("");
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [durumFiltre, setDurumFiltre] = useState<Durum | "hepsi">("hepsi");
  const [alacakGorunum, setAlacakGorunum] = useState<AlacakGorunum>("alacak");
  const [panel, setPanelHam] = useState<Panel | null>(null);
  // Kapanan form kayarak insin diye kısa süre daha ekranda tutulur.
  const [kapanan, setKapanan] = useState<Panel | null>(null);
  const panelRef = useRef<Panel | null>(null);
  const setPanel = useCallback((p: Panel | null) => {
    const onceki = panelRef.current;
    panelRef.current = p;
    setKapanan(!p && onceki && !azHareketMi() ? onceki : null);
    setPanelHam(p);
  }, []);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [nokta, setNokta] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [bildirim, setBildirim] = useState<{ m: string; hata?: boolean; id: number; eylem?: Eylem } | null>(null);
  const [yazdir, setYazdir] = useState<Yazdir | null>(null);
  const bugun = bugunISO();

  const yukle = useCallback(async () => {
    setHata("");
    const r = await fetch("/api/matara/veri", { cache: "no-store" }).catch(() => null);
    if (!r) return setHata("Bağlantı yok. İnternetini kontrol edip yenile.");
    if (r.status === 401) return setOturum(false);
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; veri?: Veri; hata?: string; bakim?: string };
    if (j.bakim) return bakimBildir(j.bakim);
    if (!j.ok || !j.veri) return setHata(j.hata || "Veriler okunamadı.");
    setOturum(true);
    setVeri(j.veri);
  }, []);

  useEffect(() => {
    // İlk açılışta oturum ve veri tek istekte.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void yukle();
    const acildi = () => void yukle();
    window.addEventListener(ACILDI_OLAY, acildi);
    return () => window.removeEventListener(ACILDI_OLAY, acildi);
  }, [yukle]);

  useEffect(() => {
    if (!kapanan) return;
    const t = setTimeout(() => setKapanan(null), 240);
    return () => clearTimeout(t);
  }, [kapanan]);

  useEffect(() => {
    if (!bildirim) return;
    const t = setTimeout(() => setBildirim(null), bildirim.eylem ? 6000 : 2800);
    return () => clearTimeout(t);
  }, [bildirim]);

  // Telefonun geri tuşu: açık nokta ayrıntısını kapatsın.
  useEffect(() => {
    if (!nokta) return;
    history.pushState({ mt: nokta }, "");
    const geri = () => setNokta(null);
    window.addEventListener("popstate", geri);
    return () => window.removeEventListener("popstate", geri);
  }, [nokta]);

  // Yazdırma görünümü baskı bitene kadar DOM'da kalır (iPhone'da print() beklemeden döner).
  useEffect(() => {
    if (!yazdir) return;
    const bitti = () => setYazdir(null);
    window.addEventListener("afterprint", bitti);
    const t = setTimeout(() => window.print(), 80);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", bitti);
    };
  }, [yazdir]);

  const mesaj = useCallback((m: string, h?: boolean, eylem?: Eylem) => setBildirim({ m, hata: h, id: Date.now(), eylem }), []);

  const istek = useCallback(async (body: object) => {
    setMesgul(true);
    try {
      const r = await fetch("/api/matara/islem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.status === 401) {
        setOturum(false);
        return null;
      }
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; hata?: string; kayit?: unknown; bakim?: string };
      if (j.bakim) bakimBildir(j.bakim);
      if (!j.ok) {
        mesaj(j.hata || "Kaydedilemedi.", true);
        return null;
      }
      return j;
    } catch {
      mesaj("Bağlantı yok, kaydedilemedi.", true);
      return null;
    } finally {
      setMesgul(false);
    }
  }, [mesaj]);

  const anahtar: Record<Tur, keyof Veri> = { nokta: "noktalar", urun: "urunler", hareket: "hareketler", gorusme: "gorusmeler" };

  const kaydet = useCallback(async <T,>(tur: Tur, kayit: Record<string, unknown>) => {
    const j = await istek({ islem: "kaydet", tur, kayit });
    if (!j?.kayit) return null;
    const yeni = j.kayit as { id: string };
    setVeri((v) => {
      if (!v) return v;
      const k = anahtar[tur];
      const liste = v[k] as { id: string }[];
      const var_ = liste.some((x) => x.id === yeni.id);
      const sonraki = var_ ? liste.map((x) => (x.id === yeni.id ? yeni : x)) : [...liste, yeni];
      return { ...v, [k]: k === "noktalar" ? (sonraki as Veri["noktalar"]).sort((a, b) => a.no - b.no) : sonraki };
    });
    mesaj("Kaydedildi.");
    return yeni as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [istek, mesaj]);

  const sil = useCallback(async (tur: Tur, id: string) => {
    const j = await istek({ islem: "sil", tur, id });
    if (!j) return false;
    setVeri((v) => {
      if (!v) return v;
      const k = anahtar[tur];
      const sonraki: Veri = { ...v, [k]: (v[k] as { id: string }[]).filter((x) => x.id !== id) };
      if (tur === "nokta") sonraki.gorusmeler = sonraki.gorusmeler.filter((g) => g.noktaId !== id);
      return sonraki;
    });
    mesaj("Silindi.");
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [istek, mesaj]);

  // Durum anahtarı: istekler sırayla gider ki aynı noktaya peş peşe dokununca son dokunuş kalsın.
  const veriRef = useRef<Veri | null>(null);
  useEffect(() => {
    veriRef.current = veri;
  }, [veri]);
  const durumSira = useRef<Promise<unknown>>(Promise.resolve());
  const durumYap = useCallback(async function yap(d: DurumDegisim[], ileti: string, geriAlma = false): Promise<void> {
    const onceki: DurumDegisim[] = [];
    for (const x of d) {
      const n = veriRef.current?.noktalar.find((y) => y.id === x.id);
      if (n) onceki.push({ id: n.id, durum: n.durum, odeme: n.odeme, kapanis: n.kapanis, acilis: n.acilis, tadim: n.tadim });
    }
    const uygula = (liste: DurumDegisim[]) => {
      const m = new Map(liste.map((x) => [x.id, x]));
      const isle = (v: Veri | null) => (v ? { ...v, noktalar: v.noktalar.map((n) => (m.has(n.id) ? { ...n, ...m.get(n.id) } : n)) } : v);
      veriRef.current = isle(veriRef.current);
      setVeri(isle);
    };
    uygula(d);
    mesaj(ileti, false, geriAlma ? undefined : { ad: "Geri al", fn: () => void yap(onceki, "Geri alındı.", true) });
    const is = durumSira.current.then(() => istek({ islem: "durum", kayitlar: d }));
    durumSira.current = is;
    // Kaydedilemediyse ekran eski haline döner; o arada yeniden değiştirilen nokta ellenmez.
    if (!(await is)) uygula(onceki.filter((o) => veriRef.current?.noktalar.find((n) => n.id === o.id)?.durum === d.find((x) => x.id === o.id)?.durum));
  }, [istek, mesaj]);

  const cari = useMemo(() => (veri ? cariHesapla(veri.hareketler, bugun) : new Map()), [veri, bugun]);

  const noktaAc = useCallback((id: string | null) => {
    if (!id && history.state?.mt) history.back();
    setNokta(id);
    setPanel(null);
  }, [setPanel]);

  async function cikis() {
    await fetch("/api/matara/giris", { method: "DELETE" }).catch(() => null);
    setPanel(null);
    setVeri(null);
    setOturum(false);
  }

  function csv(t: "nokta" | "hareket" | "alacak") {
    if (!veri) return;
    if (t === "alacak") {
      csvIndir(`matara-alacak-${bugun}.csv`, [
        ["No", "Nokta", "Bölge", "Telefon", "Bakiye", "Vadesi gelmemiş", "1-30 gün", "31-60 gün", "61-90 gün", "90+ gün", "Gecikme gün", "Ort. ödeme gün", "Risk"],
        ...veri.noktalar
          .map((n) => ({ n, c: cari.get(n.id) || BOS_CARI }))
          .filter((x) => x.c.bakiye > 0)
          .map(({ n, c }) => [n.no, n.ad, n.bolge, n.telefon, c.bakiye, ...c.yas, c.gecikmeGun, c.odemeGun ?? "", RISK_AD[c.risk as keyof typeof RISK_AD]]),
      ]);
      return;
    }
    if (t === "nokta") {
      csvIndir(`matara-noktalar-${bugun}.csv`, [
        ["No", "Nokta", "Bölge", "Durum", "Yetkili", "Telefon", "Ödeme", "Vade gün", "Kapanış", "Açılış", "Tadım", "Toplam satış", "Toplam tahsilat", "Bakiye", "Vadesi geçen", "Not"],
        ...veri.noktalar.map((n) => {
          const c = cari.get(n.id) || BOS_CARI;
          return [n.no, n.ad, n.bolge, durumAd(n.durum), n.yetkili, n.telefon, n.odeme === "pesin" || n.durum === "pesin" ? "Peşin" : "Vadeli", n.vadeGun, n.kapanis, n.acilis, n.tadim, c.satis, c.tahsilat, c.bakiye, c.geciken, n.not];
        }),
      ]);
    } else {
      const ad = new Map(veri.noktalar.map((n) => [n.id, n.ad]));
      csvIndir(`matara-hareketler-${bugun}.csv`, [
        ["Tarih", "Tür", "Nokta", "Tutar", "Vade", "Yöntem", "Çek/senet vadesi", "Evrak durumu", "Belge no", "Kalemler", "İskonto %", "Not"],
        ...[...veri.hareketler].sort((a, b) => a.tarih.localeCompare(b.tarih)).map((h) => [
          h.tarih, h.tip === "satis" ? "Satış" : "Tahsilat", ad.get(h.noktaId) || "", h.tutar, h.vade, YONTEMLER.find((y) => y.id === h.yontem)?.ad || "", h.cekVade,
          evrakMi(h) ? EVRAK_DURUMLARI.find((d) => d.id === (h.evrakDurum || "portfoy"))?.kisa || "" : "", h.belgeNo,
          h.kalemler.map((k) => `${k.adet}x ${k.ad} @${k.fiyat}`).join(", "), h.iskonto || "", h.not,
        ]),
      ]);
    }
  }

  if (oturum === false) return <Giris tamam={() => { setOturum(null); void yukle(); }} />;
  if (!veri && !hata) return <Iskelet />;
  if (!veri) {
    return (
      <main className={s.giris}>
        <MahzenDesen className={s.girisDesen} />
        <div className={s.yukleniyor}>
          {hata ? (
            <>
              <p>{hata}</p>
              <button type="button" className={s.anaBtn} onClick={() => void yukle()}><RefreshCw size={16} /> Tekrar dene</button>
            </>
          ) : null}
        </div>
      </main>
    );
  }

  const gorunenPanel = panel ?? kapanan;
  const ctx: Ctx = { veri, cari, bugun, kaydet, sil, durumYap, ac: setPanel, noktaAc, mesaj, mesgul, kapaniyor: !panel && !!kapanan, yazdir: (y) => { setPanel(null); setYazdir(y); } };
  const secIndeks = nokta ? -1 : SEKMELER.findIndex((x) => x.id === sekme);
  const yenile = () => {
    if (yenileniyor) return;
    setYenileniyor(true);
    void yukle().then(() => {
      setYenileniyor(false);
      mesaj("Güncellendi.");
    });
  };
  const git: Git = (k, opt) => {
    if (opt?.durum) setDurumFiltre(opt.durum);
    if (k === "alacak") setAlacakGorunum(opt?.alacak || "alacak");
    setSekme(k);
    window.scrollTo({ top: 0 });
  };
  const gecikenSayi = [...cari.values()].filter((c) => c.geciken > 0).length;

  return (
    <MataraCtx.Provider value={ctx}>
      <div className={s.kabuk}>
        <aside className={s.yan}>
          <div className={s.marka}>
            <span className={s.markaIkon}><Wine size={22} /></span>
            <div>
              <b>Matara</b>
              <span>Saha defteri</span>
            </div>
          </div>
          <nav>
            {SEKMELER.map(({ id, ad, ikon: I }) => (
              <button key={id} type="button" className={sekme === id && !nokta ? s.yanSecili : ""} onClick={() => { setSekme(id); noktaAc(null); }}>
                <I size={19} /> {ad}
                {id === "alacak" && gecikenSayi ? <i className={s.rozet} aria-hidden title={`${gecikenSayi} noktada vadesi geçen alacak`}>{gecikenSayi}</i> : null}
              </button>
            ))}
          </nav>
          <button type="button" className={s.anaBtn} onClick={() => setPanel({ t: "hizli" })}><Plus size={18} /> Yeni kayıt</button>
          <button type="button" className={s.yanAlt} onClick={() => setPanel({ t: "ayarlar" })}><Settings size={18} /> Raporlar ve ayarlar</button>
        </aside>

        <div className={s.ana}>
          <header className={s.ust}>
            <div>
              <small>Matara Wine Cellar · {ayAdi(bugun.slice(0, 7))}</small>
              <h1>{BASLIK[sekme]}</h1>
            </div>
            <div className={s.ustSag}>
              <button type="button" className={`${s.ikonBtn} ${yenileniyor ? s.donuyor : ""}`} onClick={yenile} aria-label="Yenile" title="Yenile" aria-busy={yenileniyor}><RefreshCw size={19} /></button>
              <button type="button" className={`${s.ikonBtn} ${s.yalnizTelefon}`} onClick={() => setPanel({ t: "ayarlar" })} aria-label="Raporlar ve ayarlar"><Settings size={19} /></button>
            </div>
          </header>

          <main className={s.icerik} key={sekme}>
            {sekme === "ozet" ? <Ozet git={git} /> : null}
            {sekme === "noktalar" ? <Noktalar durum={durumFiltre} setDurum={setDurumFiltre} /> : null}
            {sekme === "alacak" ? <Alacak gorunum={alacakGorunum} setGorunum={setAlacakGorunum} /> : null}
            {sekme === "hareketler" ? <Hareketler /> : null}
            {sekme === "ajanda" ? <Ajanda /> : null}
            {sekme === "urunler" ? <Urunler yazdirFiyat={() => setYazdir({ t: "fiyat" })} /> : null}
          </main>
        </div>

        {nokta ? <NoktaDetay key={nokta} id={nokta} /> : null}

        <button type="button" className={s.fab} onClick={() => setPanel({ t: "hizli" })} aria-label="Yeni kayıt"><Plus size={26} /></button>

        <nav className={s.altNav}>
          <span className={s.altHap} style={{ transform: `translateX(${Math.max(secIndeks, 0) * 100}%)`, opacity: secIndeks < 0 ? 0 : 1 }} aria-hidden />
          {SEKMELER.map(({ id, ad, ikon: I }) => (
            <button key={id} type="button" className={sekme === id && !nokta ? s.altSecili : ""} onClick={() => { setSekme(id); noktaAc(null); window.scrollTo({ top: 0 }); }}>
              <span><I size={21} />{id === "alacak" && gecikenSayi ? <i className={s.rozet} aria-hidden title={`${gecikenSayi} noktada vadesi geçen alacak`}>{gecikenSayi}</i> : null}</span>
              {ad}
            </button>
          ))}
        </nav>

        {gorunenPanel?.t === "hizli" ? <HizliMenu /> : null}
        {gorunenPanel?.t === "nokta" ? <NoktaFormu kayit={gorunenPanel.kayit} /> : null}
        {gorunenPanel?.t === "satis" ? <SatisFormu kayit={gorunenPanel.kayit} noktaId={gorunenPanel.noktaId} /> : null}
        {gorunenPanel?.t === "tahsilat" ? <TahsilatFormu kayit={gorunenPanel.kayit} noktaId={gorunenPanel.noktaId} tutar={gorunenPanel.tutar} /> : null}
        {gorunenPanel?.t === "gorusme" ? <GorusmeFormu kayit={gorunenPanel.kayit} noktaId={gorunenPanel.noktaId} /> : null}
        {gorunenPanel?.t === "urun" ? <UrunFormu kayit={gorunenPanel.kayit} /> : null}
        {gorunenPanel?.t === "ekstre" ? <EkstreFormu noktaId={gorunenPanel.noktaId} /> : null}
        {gorunenPanel?.t === "durum" ? <DurumFormu key={gorunenPanel.noktaId} noktaId={gorunenPanel.noktaId} /> : null}
        {gorunenPanel?.t === "evrak" ? <EvrakFormu key={gorunenPanel.kayit.id} kayit={gorunenPanel.kayit} /> : null}
        {gorunenPanel?.t === "ayarlar" ? <Ayarlar cikis={cikis} yazdir={(t) => { setPanel(null); setYazdir({ t }); }} csv={csv} /> : null}
        {gorunenPanel?.t === "sifre" ? <SifreFormu /> : null}

        {bildirim ? (
          <div key={bildirim.id} className={`${s.bildirim} ${bildirim.hata ? s.bildirimHata : ""} ${bildirim.eylem ? s.bildirimEylemli : ""}`} role="status">
            <span>{bildirim.m}</span>
            {bildirim.eylem ? <button type="button" onClick={() => { bildirim.eylem!.fn(); setBildirim(null); }}>{bildirim.eylem.ad}</button> : null}
          </div>
        ) : null}
      </div>

      {yazdir ? <YazdirmaSayfasi y={yazdir} veri={veri} cari={cari} bugun={bugun} /> : null}
    </MataraCtx.Provider>
  );
}
