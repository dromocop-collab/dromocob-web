"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeftRight, CalendarDays, LayoutDashboard, Lock, Plus, RefreshCw, Settings, Store, Wine } from "lucide-react";
import { DURUMLAR, YONTEMLER } from "@/lib/matara/tipler";
import type { Durum, Tur, Veri } from "@/lib/matara/tipler";
import { MataraCtx, type Ctx, type Panel } from "./baglam";
import { Ajanda, Hareketler, NoktaDetay, Noktalar, Ozet, Urunler, durumAd } from "./ekranlar";
import { Ayarlar, GorusmeFormu, HizliMenu, NoktaFormu, SatisFormu, SifreFormu, TahsilatFormu, UrunFormu } from "./formlar";
import { MahzenDesen } from "./desen";
import { azHareketMi } from "./hareket";
import { BOS_CARI, ayAdi, bugunISO, cariHesapla, csvIndir, ekstre, tarihYaz, tl } from "./hesap";
import s from "./matara.module.css";

type Sekme = "ozet" | "noktalar" | "hareketler" | "ajanda" | "urunler";
type Yazdir = { t: "rapor" | "alacak" | "fiyat" } | { t: "ekstre"; id: string };

const SEKMELER: { id: Sekme; ad: string; ikon: typeof Store }[] = [
  { id: "ozet", ad: "Özet", ikon: LayoutDashboard },
  { id: "noktalar", ad: "Noktalar", ikon: Store },
  { id: "hareketler", ad: "Hesap", ikon: ArrowLeftRight },
  { id: "ajanda", ad: "Ajanda", ikon: CalendarDays },
  { id: "urunler", ad: "Ürünler", ikon: Wine },
];
const BASLIK: Record<Sekme, string> = { ozet: "Özet", noktalar: "Noktalar", hareketler: "Satış ve tahsilat", ajanda: "Ajanda", urunler: "Ürünler ve fiyatlar" };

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
    const j = r ? ((await r.json().catch(() => ({}))) as { ok?: boolean; hata?: string }) : { hata: "Bağlantı yok." };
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
  const [bildirim, setBildirim] = useState<{ m: string; hata?: boolean; id: number } | null>(null);
  const [yazdir, setYazdir] = useState<Yazdir | null>(null);
  const bugun = bugunISO();

  const yukle = useCallback(async () => {
    setHata("");
    const r = await fetch("/api/matara/veri", { cache: "no-store" }).catch(() => null);
    if (!r) return setHata("Bağlantı yok. İnternetini kontrol edip yenile.");
    if (r.status === 401) return setOturum(false);
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; veri?: Veri; hata?: string };
    if (!j.ok || !j.veri) return setHata(j.hata || "Veriler okunamadı.");
    setOturum(true);
    setVeri(j.veri);
  }, []);

  useEffect(() => {
    // İlk açılışta oturum ve veri tek istekte.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void yukle();
  }, [yukle]);

  useEffect(() => {
    if (!kapanan) return;
    const t = setTimeout(() => setKapanan(null), 240);
    return () => clearTimeout(t);
  }, [kapanan]);

  useEffect(() => {
    if (!bildirim) return;
    const t = setTimeout(() => setBildirim(null), 2800);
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

  const mesaj = useCallback((m: string, h?: boolean) => setBildirim({ m, hata: h, id: Date.now() }), []);

  const istek = useCallback(async (body: object) => {
    setMesgul(true);
    try {
      const r = await fetch("/api/matara/islem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.status === 401) {
        setOturum(false);
        return null;
      }
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; hata?: string; kayit?: unknown };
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

  function csv(t: "nokta" | "hareket") {
    if (!veri) return;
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
        ["Tarih", "Tür", "Nokta", "Tutar", "Vade", "Yöntem", "Çek/senet vadesi", "Belge no", "Kalemler", "İskonto %", "Not"],
        ...[...veri.hareketler].sort((a, b) => a.tarih.localeCompare(b.tarih)).map((h) => [
          h.tarih, h.tip === "satis" ? "Satış" : "Tahsilat", ad.get(h.noktaId) || "", h.tutar, h.vade, YONTEMLER.find((y) => y.id === h.yontem)?.ad || "", h.cekVade, h.belgeNo,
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
  const ctx: Ctx = { veri, cari, bugun, kaydet, sil, ac: setPanel, noktaAc, mesaj, mesgul, kapaniyor: !panel && !!kapanan };
  const secIndeks = nokta ? -1 : SEKMELER.findIndex((x) => x.id === sekme);
  const yenile = () => {
    if (yenileniyor) return;
    setYenileniyor(true);
    void yukle().then(() => {
      setYenileniyor(false);
      mesaj("Güncellendi.");
    });
  };
  const git = (k: "noktalar" | "hareketler" | "ajanda", d?: Durum) => {
    if (d) setDurumFiltre(d);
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
                {id === "ajanda" && gecikenSayi ? <i className={s.rozet}>{gecikenSayi}</i> : null}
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
            {sekme === "hareketler" ? <Hareketler /> : null}
            {sekme === "ajanda" ? <Ajanda /> : null}
            {sekme === "urunler" ? <Urunler yazdirFiyat={() => setYazdir({ t: "fiyat" })} /> : null}
          </main>
        </div>

        {nokta ? <NoktaDetay key={nokta} id={nokta} yazdirEkstre={(id) => setYazdir({ t: "ekstre", id })} /> : null}

        <button type="button" className={s.fab} onClick={() => setPanel({ t: "hizli" })} aria-label="Yeni kayıt"><Plus size={26} /></button>

        <nav className={s.altNav}>
          <span className={s.altHap} style={{ transform: `translateX(${Math.max(secIndeks, 0) * 100}%)`, opacity: secIndeks < 0 ? 0 : 1 }} aria-hidden />
          {SEKMELER.map(({ id, ad, ikon: I }) => (
            <button key={id} type="button" className={sekme === id && !nokta ? s.altSecili : ""} onClick={() => { setSekme(id); noktaAc(null); window.scrollTo({ top: 0 }); }}>
              <span><I size={21} />{id === "ajanda" && gecikenSayi ? <i className={s.rozet}>{gecikenSayi}</i> : null}</span>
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
        {gorunenPanel?.t === "ayarlar" ? <Ayarlar cikis={cikis} yazdir={(t) => { setPanel(null); setYazdir({ t }); }} csv={csv} /> : null}
        {gorunenPanel?.t === "sifre" ? <SifreFormu /> : null}

        {bildirim ? <div key={bildirim.id} className={`${s.bildirim} ${bildirim.hata ? s.bildirimHata : ""}`} role="status">{bildirim.m}</div> : null}
      </div>

      {yazdir ? <YazdirmaSayfasi y={yazdir} veri={veri} cari={cari} bugun={bugun} /> : null}
    </MataraCtx.Provider>
  );
}

function YazdirmaSayfasi({ y, veri, cari, bugun }: { y: Yazdir; veri: Veri; cari: Ctx["cari"]; bugun: string }) {
  const altBilgi = `Matara Wine Cellar · ${Number(bugun.slice(8, 10))} ${ayAdi(bugun.slice(0, 7))}`;
  if (y.t === "fiyat") {
    const liste = veri.urunler.filter((u) => u.aktif).sort((a, b) => a.tur.localeCompare(b.tur, "tr") || a.ad.localeCompare(b.ad, "tr"));
    return (
      <div className={s.yazdir}>
        <h1>Fiyat listesi</h1>
        <p className={s.yAlt}>{altBilgi}</p>
        <table>
          <thead><tr><th>Ürün</th><th>Tür</th><th>Hacim</th><th className={s.sag}>Şişe fiyatı</th></tr></thead>
          <tbody>{liste.map((u) => <tr key={u.id}><td>{u.ad}{u.not ? <small>{u.not}</small> : null}</td><td>{u.tur}</td><td>{u.hacim ? `${u.hacim} cl` : ""}</td><td className={s.sag}>{tl(u.fiyat)}</td></tr>)}</tbody>
        </table>
      </div>
    );
  }
  if (y.t === "ekstre") {
    const n = veri.noktalar.find((x) => x.id === y.id);
    const c = cari.get(y.id) || BOS_CARI;
    return (
      <div className={s.yazdir}>
        <h1>Hesap ekstresi: {n?.ad}</h1>
        <p className={s.yAlt}>{altBilgi}</p>
        <table>
          <thead><tr><th>Tarih</th><th>Açıklama</th><th className={s.sag}>Borç</th><th className={s.sag}>Alacak</th><th className={s.sag}>Bakiye</th></tr></thead>
          <tbody>
            {ekstre(veri.hareketler, y.id).map(({ h, bakiye }) => (
              <tr key={h.id}>
                <td>{tarihYaz(h.tarih)}</td>
                <td>{h.tip === "satis" ? `Satış${h.kalemler.length ? `: ${h.kalemler.map((k) => `${k.adet} × ${k.ad}`).join(", ")}` : ""}` : `Tahsilat (${YONTEMLER.find((x) => x.id === h.yontem)?.ad || ""})`}{h.belgeNo ? ` · ${h.belgeNo}` : ""}</td>
                <td className={s.sag}>{h.tip === "satis" ? tl(h.tutar) : ""}</td>
                <td className={s.sag}>{h.tip === "tahsilat" ? tl(h.tutar) : ""}</td>
                <td className={s.sag}>{tl(bakiye)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.yToplam}>Güncel bakiye: <b>{tl(c.bakiye)}</b>{c.geciken ? ` · vadesi geçen ${tl(c.geciken)}` : ""}</p>
      </div>
    );
  }
  if (y.t === "alacak") {
    const liste = veri.noktalar.map((n) => ({ n, c: cari.get(n.id) || BOS_CARI })).filter((x) => x.c.bakiye > 0).sort((a, b) => b.c.geciken - a.c.geciken || b.c.bakiye - a.c.bakiye);
    const top = liste.reduce((t, x) => t + x.c.bakiye, 0);
    return (
      <div className={s.yazdir}>
        <h1>Alacak listesi</h1>
        <p className={s.yAlt}>{altBilgi} · {liste.length} nokta · toplam {tl(top)}</p>
        <table>
          <thead><tr><th>#</th><th>Nokta</th><th>Telefon</th><th className={s.sag}>Bakiye</th><th className={s.sag}>Vadesi geçen</th></tr></thead>
          <tbody>{liste.map(({ n, c }) => <tr key={n.id}><td>{n.no}</td><td>{n.ad}</td><td>{n.telefon}</td><td className={s.sag}>{tl(c.bakiye)}</td><td className={s.sag}>{c.geciken ? tl(c.geciken) : ""}</td></tr>)}</tbody>
        </table>
      </div>
    );
  }
  return (
    <div className={s.yazdir}>
      <h1>Noktalar: sezon durumu</h1>
      <p className={s.yAlt}>{altBilgi} · {veri.noktalar.length} nokta. Numaralar nokta listesindeki sıradır.</p>
      {DURUMLAR.map((d) => {
        const liste = veri.noktalar.filter((n) => n.durum === d.id);
        if (!liste.length) return null;
        return (
          <section key={d.id}>
            <h2>{d.ad} ({liste.length})</h2>
            <table className={s.sabitTablo}>
              <colgroup><col style={{ width: "7%" }} /><col style={{ width: "33%" }} /><col style={{ width: "44%" }} /><col style={{ width: "16%" }} /></colgroup>
              <thead><tr><th>#</th><th>Nokta</th><th>Not</th><th className={s.sag}>Bakiye</th></tr></thead>
              <tbody>
                {liste.map((n) => {
                  const c = cari.get(n.id) || BOS_CARI;
                  return <tr key={n.id}><td>{n.no}</td><td>{n.ad}</td><td>{n.not}</td><td className={s.sag}>{c.bakiye ? tl(c.bakiye) : ""}</td></tr>;
                })}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
