"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle, Ban, Banknote, CalendarDays, Check, CircleCheck, ChevronLeft, ChevronRight, FileText, HandCoins, ListChecks, MapPin, MessageCircle, NotebookPen,
  Pencil, Phone, Plus, Printer, Receipt, ScrollText, Search, Store, TrendingUp, Wallet, Wine,
} from "lucide-react";
import { DURUMLAR } from "@/lib/matara/tipler";
import type { Durum, Hareket, Nokta } from "@/lib/matara/tipler";
import { useMatara } from "./baglam";
import { MahzenDesen } from "./desen";
import { useSayac } from "./hareket";
import { BOS_CARI, OLAY_AD, RISK_AD, RISK_SIRA, ajanda, ara, ayAdi, ekstre, evrakDurumu, evrakMi, gecerliTahsilat, gunEkle, gunFarki, goreceli, tarihYaz, tl, tlKisa, type Cari, type Olay } from "./hesap";
import { acikSatislar, telLink, waLink, yontemAd } from "./alacak";
import { DurumAnahtari, SezonKart, TopluCubuk, acikDurum, acilisYazi, calisiyorMu } from "./durum";
import { EvrakEtiket, HatirlatBtn, Rapor, RiskEtiket, YasOzet, type AlacakGorunum } from "./alacakEkran";
import s from "./matara.module.css";

export const durumAd = (d: Durum) => DURUMLAR.find((x) => x.id === d)?.kisa || d;

export function DurumEtiket({ d }: { d: Durum }) {
  return <span className={`${s.etiket} ${s[`d_${d}`]}`}>{durumAd(d)}</span>;
}

export type Git = (sekme: "noktalar" | "hareketler" | "ajanda" | "alacak", opt?: { durum?: Durum; alacak?: AlacakGorunum }) => void;

function hareketBaslik(h: Hareket) {
  if (h.tip === "tahsilat") return `Tahsilat · ${yontemAd(h.yontem)}`;
  if (h.kalemler.length) {
    const adet = h.kalemler.reduce((t, k) => t + k.adet, 0);
    return h.kalemler.length === 1 ? `${h.kalemler[0].adet} × ${h.kalemler[0].ad}` : `Satış · ${adet} şişe, ${h.kalemler.length} çeşit`;
  }
  return "Satış";
}

// ── Özet ──
export function Ozet({ git }: { git: Git }) {
  const { veri, cari, bugun, ac, noktaAc } = useMatara();
  const ay = bugun.slice(0, 7);
  const toplam = useMemo(() => {
    let alacak = 0, geciken = 0, gecikenSayi = 0;
    const yas = [0, 0, 0, 0, 0];
    for (const c of cari.values()) {
      if (c.bakiye > 0) alacak += c.bakiye;
      if (c.geciken > 0) { geciken += c.geciken; gecikenSayi++; }
      c.yas.forEach((x: number, i: number) => (yas[i] += x));
    }
    const buAy = veri.hareketler.filter((h) => h.tarih.startsWith(ay));
    const satis = buAy.filter((h) => h.tip === "satis").reduce((t, h) => t + h.tutar, 0);
    const tahsilat = buAy.filter(gecerliTahsilat).reduce((t, h) => t + h.tutar, 0);
    const sise = buAy.filter((h) => h.tip === "satis").reduce((t, h) => t + h.kalemler.reduce((x, k) => x + k.adet, 0), 0);
    const portfoy = veri.hareketler.filter((h) => evrakMi(h) && evrakDurumu(h) === "portfoy");
    return { alacak, geciken, gecikenSayi, satis, tahsilat, sise, yas, portfoy: portfoy.reduce((t, h) => t + h.tutar, 0), portfoySayi: portfoy.length, vadesiGelen: portfoy.filter((h) => h.cekVade && h.cekVade <= bugun).length };
  }, [veri.hareketler, cari, ay, bugun]);

  const sayim = DURUMLAR.map((d) => ({ ...d, n: veri.noktalar.filter((n) => n.durum === d.id).length })).filter((d) => d.n > 0);
  const olaylar = useMemo(() => ajanda(veri, cari, bugun), [veri, cari, bugun]);
  const yakin = olaylar.filter((o) => o.gecikti || o.tarih >= bugun).slice(0, 6);
  const borclular = veri.noktalar
    .map((n) => ({ n, c: cari.get(n.id) || BOS_CARI }))
    .filter((x) => x.c.bakiye > 0)
    .sort((a, b) => RISK_SIRA[b.c.risk] - RISK_SIRA[a.c.risk] || b.c.geciken - a.c.geciken || b.c.bakiye - a.c.bakiye)
    .slice(0, 5);
  const son = [...veri.hareketler].sort((a, b) => b.tarih.localeCompare(a.tarih) || b.olusturma - a.olusturma).slice(0, 5);
  const ad = new Map(veri.noktalar.map((n) => [n.id, n]));
  const ayKisa = ayAdi(ay).split(" ")[0];
  const acikNokta = veri.noktalar.filter((n) => (cari.get(n.id)?.bakiye || 0) > 0).length;
  const sAlacak = useSayac(toplam.alacak);
  const sGeciken = useSayac(toplam.geciken);
  const sSatis = useSayac(toplam.satis);
  const sTahsilat = useSayac(toplam.tahsilat);
  const sPortfoy = useSayac(toplam.portfoy);

  return (
    <div className={s.ekran}>
      <section className={s.kpiIzgara}>
        <div className={`${s.kpi} ${s.kpiAna}`}>
          <MahzenDesen />
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><Wallet size={15} /></i>Toplam alacak</span>
          <b>{tl(sAlacak)}</b>
          <small>{acikNokta ? `${acikNokta} noktada açık bakiye` : "Açık bakiye yok, tüm hesaplar kapalı"}</small>
        </div>
        <button type="button" className={`${s.kpi} ${toplam.geciken ? s.kpiUyari : s.kpiIyi}`} onClick={() => git("alacak")}>
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><AlertTriangle size={14} /></i>Vadesi geçen</span>
          <b>{tl(sGeciken)}</b>
          {toplam.gecikenSayi ? <small>{toplam.gecikenSayi} nokta</small> : <small className={s.kpiRozet}><CircleCheck size={13} /> Gecikme yok</small>}
        </button>
        <button type="button" className={`${s.kpi} ${toplam.satis ? "" : s.kpiBos}`} onClick={() => (toplam.satis ? git("hareketler") : ac({ t: "satis" }))}>
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><TrendingUp size={14} /></i>{ayKisa} satışı</span>
          <b>{tlKisa(sSatis)}</b>
          {toplam.satis ? <small>{toplam.sise ? `${toplam.sise} şişe` : "Bu ay satılan"}</small> : <small className={s.davet}><Plus size={13} /> Bu ay satış yok · ilkini gir</small>}
        </button>
        <button type="button" className={`${s.kpi} ${toplam.tahsilat ? "" : s.kpiBos}`} onClick={() => (toplam.tahsilat ? git("hareketler") : ac({ t: "tahsilat" }))}>
          <span className={s.kpiBaslik}><i className={`${s.kpiIkon} ${s.kpiIkonYesil}`}><Banknote size={14} /></i>{ayKisa} tahsilatı</span>
          <b>{tlKisa(sTahsilat)}</b>
          {toplam.tahsilat ? <small>Bu ay alınan</small> : <small className={s.davet}><Plus size={13} /> Bu ay tahsilat yok · al</small>}
        </button>
        <button type="button" className={`${s.kpi} ${toplam.portfoy ? "" : s.kpiBos}`} onClick={() => git("alacak", { alacak: "evrak" })}>
          <span className={s.kpiBaslik}><i className={`${s.kpiIkon} ${s.kpiIkonAmber}`}><ScrollText size={14} /></i>Çek / senet</span>
          <b>{tlKisa(sPortfoy)}</b>
          <small>{toplam.vadesiGelen ? <span className={s.kirmizi}>{toplam.vadesiGelen} evrakın vadesi geldi · durumunu işaretle</span> : toplam.portfoySayi ? `${toplam.portfoySayi} evrak portföyde` : "Portföyde evrak yok"}</small>
        </button>
      </section>

      <section className={s.kart}>
        <div className={s.kartBas}>
          <h2><i className={s.baslikIkon}><Store size={15} /></i>Noktalar</h2>
          <button type="button" className={s.metinBtn} onClick={() => git("noktalar")}>Tümü {veri.noktalar.length} <ChevronRight size={16} /></button>
        </div>
        <div className={s.dagilim} aria-hidden>
          {sayim.map((d) => <span key={d.id} className={s[`b_${d.id}`]} style={{ flexGrow: d.n }} />)}
        </div>
        <div className={s.dagilimListe}>
          {sayim.map((d) => (
            <button key={d.id} type="button" onClick={() => git("noktalar", { durum: d.id })}>
              <i className={s[`b_${d.id}`]} />
              <span>{d.kisa}</span>
              <b>{d.n}</b>
            </button>
          ))}
        </div>
      </section>

      <div className={s.ikiSutun}>
        <section className={s.kart}>
          <div className={s.kartBas}>
            <h2><i className={s.baslikIkon}><CalendarDays size={15} /></i>Yaklaşanlar</h2>
            <button type="button" className={s.metinBtn} onClick={() => git("ajanda")}>Ajanda <ChevronRight size={16} /></button>
          </div>
          {yakin.length ? <OlayListe olaylar={yakin} /> : <p className={s.bosNot}><CalendarDays size={18} /> Planlı tadım, açılış ya da vade yok.</p>}
        </section>

        <section className={s.kart}>
          <div className={s.kartBas}>
            <h2><i className={s.baslikIkon}><Banknote size={15} /></i>Tahsilat bekleyenler</h2>
            {borclular.length ? <button type="button" className={s.metinBtn} onClick={() => git("alacak")}>Alacaklar <ChevronRight size={16} /></button> : null}
          </div>
          {borclular.length ? <YasOzet yas={toplam.yas} /> : null}
          {borclular.length ? (
            <ul className={s.satirListe}>
              {borclular.map(({ n, c }) => (
                <li key={n.id}>
                  <button type="button" className={s.satir} onClick={() => noktaAc(n.id)}>
                    <span className={s.satirAna}>
                      <b>{n.ad}</b>
                      <small className={c.geciken ? s.kirmizi : ""}>{c.geciken ? `${tl(c.geciken)} vadesi geçti · ${tarihYaz(c.enEskiGecikme)}'den beri` : `Son hareket ${tarihYaz(c.sonHareket)}`}</small>
                    </span>
                    <span className={s.satirSag}>
                      <b className={s.tutar}>{tl(c.bakiye)}</b>
                      <RiskEtiket r={c.risk} kisa />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.bosNot}><CircleCheck size={18} /> Açık bakiye yok. Satış girdikçe burada görünür.</p>
          )}
        </section>
      </div>

      <section className={s.kart}>
        <div className={s.kartBas}>
          <h2><i className={s.baslikIkon}><Receipt size={15} /></i>Son hareketler</h2>
          <button type="button" className={s.metinBtn} onClick={() => git("hareketler")}>Tümü <ChevronRight size={16} /></button>
        </div>
        {son.length ? (
          <ul className={s.satirListe}>
            {son.map((h) => (
              <li key={h.id}>
                <HareketSatir h={h} nokta={ad.get(h.noktaId)} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={s.bosKutu}>
            <p>İlk satışını ya da tahsilatını gir; alacaklar, vadeler ve ajanda kendiliğinden dolar.</p>
            <div className={s.dugmeSira}>
              <button type="button" className={s.anaBtn} onClick={() => ac({ t: "satis" })}><Receipt size={17} /> Satış gir</button>
              <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "urun" })}><Wine size={17} /> Ürün ekle</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function HareketSatir({ h, nokta, bakiye }: { h: Hareket; nokta?: Nokta; bakiye?: number }) {
  const { ac } = useMatara();
  const satis = h.tip === "satis";
  const karsiliksiz = !gecerliTahsilat(h) && !satis;
  return (
    <button type="button" className={s.satir} onClick={() => ac(satis ? { t: "satis", kayit: h } : { t: "tahsilat", kayit: h })}>
      <span className={`${s.hIkon} ${satis ? s.hSatis : s.hTahsilat}`}>{satis ? <Receipt size={17} /> : <Banknote size={17} />}</span>
      <span className={s.satirAna}>
        <b>{nokta ? nokta.ad : hareketBaslik(h)}</b>
        <small>
          {nokta ? `${hareketBaslik(h)} · ` : ""}
          {tarihYaz(h.tarih)}
          {satis && h.vade && h.vade !== h.tarih ? ` · vade ${tarihYaz(h.vade)}` : ""}
          {h.cekVade ? ` · vade ${tarihYaz(h.cekVade)}` : ""}
          {h.belgeNo ? ` · ${h.belgeNo}` : ""}
        </small>
        {evrakMi(h) ? <span className={s.satirEtiket}><EvrakEtiket h={h} /></span> : null}
      </span>
      <span className={s.satirSag}>
        <b className={`${satis ? s.tutar : s.yesil} ${karsiliksiz ? s.ustuCizili : ""}`}>{satis ? "" : "−"}{tl(h.tutar)}</b>
        {bakiye !== undefined ? <small>Bakiye {tl(bakiye)}</small> : null}
      </span>
    </button>
  );
}

function OlayListe({ olaylar }: { olaylar: Olay[] }) {
  const { noktaAc, ac, kaydet, bugun } = useMatara();
  return (
    <ul className={s.satirListe}>
      {olaylar.map((o) => (
        <li key={o.anahtar} className={s.olaySatir}>
          <button type="button" className={s.satir} onClick={() => (o.gorusme ? ac({ t: "gorusme", kayit: o.gorusme }) : noktaAc(o.noktaId))}>
            <span className={`${s.tarihKutu} ${o.gecikti ? s.tarihGecti : ""}`}>
              <b>{Number(o.tarih.slice(8, 10))}</b>
              <small>{tarihYaz(o.tarih, false).split(" ")[1]}</small>
            </span>
            <span className={s.satirAna}>
              <b>{o.baslik}</b>
              <small>
                <span className={`${s.olayTur} ${s[`o_${o.tur}`]}`}>{OLAY_AD[o.tur]}</span> {o.gecikti ? <span className={s.kirmizi}>{goreceli(o.tarih, bugun)}</span> : goreceli(o.tarih, bugun)}
                {o.tur === "gorusme" ? ` · ${o.ayrinti}` : ""}
              </small>
            </span>
            {o.tutar ? <b className={s.tutar}>{tl(o.tutar)}</b> : null}
          </button>
          {o.gorusme ? (
            <button type="button" className={s.tikBtn} aria-label="Yapıldı olarak işaretle" title="Yapıldı" onClick={() => kaydet("gorusme", { ...o.gorusme, tamam: true })}>
              <Check size={18} />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

// ── Noktalar ──
type Siralama = "no" | "durum" | "ad" | "bakiye" | "risk";

const DURUM_SIRA = Object.fromEntries(["acik", "pesin", "gorusulecek", "kapali", "pasif"].map((d, i) => [d, i])) as Record<Durum, number>;

export function Noktalar({ durum, setDurum }: { durum: Durum | "hepsi"; setDurum: (d: Durum | "hepsi") => void }) {
  const { veri, cari, noktaAc, ac, bugun, durumYap } = useMatara();
  // Seçim modu: null kapalı. Toplu aç/kapat için.
  const [secim, setSecim] = useState<Set<string> | null>(null);
  const sec = (id: string) => setSecim((o) => {
    const y = new Set(o);
    if (!y.delete(id)) y.add(id);
    return y;
  });
  // Süzgeç açıldığı andaki üyeler: anahtarla durumu değişen kart parmağın altından kaymasın,
  // süzgeç değişene kadar yerinde kalsın.
  const [uyeler, setUyeler] = useState(() => ({ durum, idler: new Set(veri.noktalar.filter((n) => n.durum === durum).map((n) => n.id)) }));
  if (uyeler.durum !== durum) setUyeler({ durum, idler: new Set(veri.noktalar.filter((n) => n.durum === durum).map((n) => n.id)) });
  const acilacak = veri.noktalar.filter((n) => n.durum === "kapali" && n.acilis && n.acilis <= bugun);
  const [q, setQ] = useState("");
  const [bolge, setBolge] = useState("");
  const [sira, setSira] = useState<Siralama>("no");
  const bolgeler = useMemo(() => Array.from(new Set(veri.noktalar.map((n) => n.bolge).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")), [veri.noktalar]);

  const liste = useMemo(() => {
    const aq = ara(q.trim());
    return veri.noktalar
      .filter((n) => (durum === "hepsi" ? n.durum !== "pasif" : n.durum === durum || uyeler.idler.has(n.id)))
      .filter((n) => !bolge || n.bolge === bolge)
      .filter((n) => !aq || ara(`${n.ad} ${n.bolge} ${n.yetkili} ${n.no}`).includes(aq))
      .sort((a, b) =>
        sira === "durum" ? DURUM_SIRA[a.durum] - DURUM_SIRA[b.durum] || a.no - b.no
          : sira === "ad" ? a.ad.localeCompare(b.ad, "tr")
          : sira === "bakiye" ? (cari.get(b.id)?.bakiye || 0) - (cari.get(a.id)?.bakiye || 0)
          : sira === "risk" ? RISK_SIRA[(cari.get(b.id) || BOS_CARI).risk as Cari["risk"]] - RISK_SIRA[(cari.get(a.id) || BOS_CARI).risk as Cari["risk"]] || (cari.get(b.id)?.geciken || 0) - (cari.get(a.id)?.geciken || 0)
          : a.no - b.no
      );
  }, [veri.noktalar, durum, uyeler, bolge, q, sira, cari]);

  return (
    <div className={s.ekran}>
      <div className={s.aracCubugu}>
        <label className={s.aramaKutu}>
          <Search size={18} />
          <input type="search" placeholder="Nokta, bölge, yetkili ara" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Nokta ara" />
        </label>
        <select className={s.kucukSec} value={bolge} onChange={(e) => setBolge(e.target.value)} aria-label="Bölge">
          <option value="">Tüm bölgeler</option>
          {bolgeler.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select className={s.kucukSec} value={sira} onChange={(e) => setSira(e.target.value as Siralama)} aria-label="Sıralama">
          <option value="no">Sıra no</option>
          <option value="durum">Açık olanlar önce</option>
          <option value="ad">Ada göre</option>
          <option value="bakiye">Bakiyeye göre</option>
          <option value="risk">Riske göre</option>
        </select>
      </div>
      <div className={s.filtreSatir}>
      <div className={s.filtreSerit} role="tablist">
        {[{ id: "hepsi" as const, kisa: "Hepsi" }, ...DURUMLAR].map((d) => {
          const n = d.id === "hepsi" ? veri.noktalar.filter((x) => x.durum !== "pasif").length : veri.noktalar.filter((x) => x.durum === d.id).length;
          if (d.id === "pasif" && !n) return null;
          return (
            <button key={d.id} type="button" role="tab" aria-selected={durum === d.id} className={durum === d.id ? s.filtreSecili : ""} onClick={() => setDurum(d.id)}>
              {d.kisa} <span>{n}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className={s.secBtn} aria-pressed={!!secim} onClick={() => setSecim(secim ? null : new Set())}><ListChecks size={17} /> {secim ? "Vazgeç" : "Toplu seç"}</button>
      </div>

      {acilacak.length && !secim ? (
        <div className={s.sezonUyari}>
          <CalendarDays size={18} />
          <p><b>{acilacak.length === 1 ? acilacak[0].ad : `${acilacak.length} nokta`}</b> için açılış tarihi geldi.</p>
          <button type="button" onClick={() => void durumYap(acilacak.map((n) => ({ id: n.id, durum: acikDurum(n) })), acilacak.length === 1 ? `${acilacak[0].ad} açıldı.` : `${acilacak.length} nokta açıldı.`)}>{acilacak.length === 1 ? "Aç" : "Hepsini aç"}</button>
        </div>
      ) : null}

      {liste.length ? (
        <ul className={`${s.noktaListe} ${secim ? s.secimde : ""}`}>
          {liste.map((n) => {
            const c = cari.get(n.id) || BOS_CARI;
            const sonraki = [n.tadim && { t: n.tadim, a: "Tadım" }, n.acilis && !calisiyorMu(n.durum) && { t: n.acilis, a: "Açılış" }]
              .filter((x): x is { t: string; a: string } => !!x && x.t >= bugun)
              .sort((a, b) => a.t.localeCompare(b.t))[0];
            return (
              <li key={n.id}>
                <div className={`${s.noktaKart} ${s[`k_${n.durum}`] || ""} ${secim?.has(n.id) ? s.noktaSecili : ""}`}>
                  {secim ? <span className={`${s.secKutu} ${secim.has(n.id) ? s.secKutuDolu : ""}`} aria-hidden>{secim.has(n.id) ? <Check size={16} /> : null}</span> : <span className={s.noktaNo}>{n.no}</span>}
                  <div className={s.noktaGovde}>
                    <div className={s.noktaUst}>
                      <button type="button" className={s.noktaAc} aria-pressed={secim ? secim.has(n.id) : undefined} onClick={() => (secim ? sec(n.id) : noktaAc(n.id))}>{n.ad}</button>
                      {secim ? <DurumEtiket d={n.durum} /> : (
                        <button type="button" className={`${s.etiket} ${s.etiketBtn} ${s[`d_${n.durum}`]}`} onClick={() => ac({ t: "durum", noktaId: n.id })} aria-label={`${n.ad} durumu: ${durumAd(n.durum)}. Değiştir`}>{durumAd(n.durum)}</button>
                      )}
                    </div>
                    <div className={s.noktaAlt}>
                      {n.bolge ? <span><MapPin size={13} /> {n.bolge}</span> : null}
                      {sonraki ? <span><CalendarDays size={13} /> {sonraki.a} {tarihYaz(sonraki.t)}</span> : null}
                      {n.durum === "kapali" && n.acilis && sonraki?.a !== "Açılış" ? <span>{n.acilis > bugun ? `Açılışa ${acilisYazi(n.acilis, bugun)}` : "Açılış tarihi geldi"}</span> : null}
                      {n.not && !sonraki ? <span className={s.notKirp}>{n.not}</span> : null}
                    </div>
                  </div>
                  {c.bakiye ? (
                    <span className={s.noktaBakiye}>
                      <b className={c.geciken ? s.kirmizi : ""}>{tl(c.bakiye)}</b>
                      <small>{c.geciken ? "vadesi geçti" : "bakiye"}</small>
                    </span>
                  ) : null}
                  {secim ? null : <DurumAnahtari n={n} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={s.bosKutu}>
          <p>{q || bolge ? "Aramaya uyan nokta yok." : "Bu grupta nokta yok."}</p>
          <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "nokta" })}><Plus size={17} /> Yeni nokta</button>
        </div>
      )}
      {secim ? (
        <TopluCubuk
          secili={veri.noktalar.filter((n) => secim.has(n.id))}
          hepsiSecili={liste.length > 0 && liste.every((n) => secim.has(n.id))}
          tumu={() => setSecim(liste.every((n) => secim.has(n.id)) ? new Set() : new Set([...secim, ...liste.map((n) => n.id)]))}
          kapat={() => setSecim(null)}
        />
      ) : null}
    </div>
  );
}

// ── Nokta ayrıntısı ──
export function NoktaDetay({ id }: { id: string }) {
  const { veri, cari, ac, noktaAc, kaydet, mesgul, bugun } = useMatara();
  const n = veri.noktalar.find((x) => x.id === id);
  const [sekme, setSekme] = useState<"hesap" | "gorusme" | "fiyat" | "bilgi">("hesap");
  const [fiyatlar, setFiyatlar] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(n?.ozelFiyat || {}).map(([k, v]) => [k, String(v).replace(".", ",")]))
  );
  if (!n) return null;
  const c = cari.get(n.id) || BOS_CARI;
  const satirlar = ekstre(veri.hareketler, n.id).reverse();
  const acik = acikSatislar(veri, c, n.id);
  const notlar = veri.gorusmeler.filter((g) => g.noktaId === n.id).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.olusturma - a.olusturma);
  const urunler = veri.urunler.filter((u) => u.aktif).sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  const tel = telLink(n.telefon);

  // "Bu satışa kadar kapat": FIFO ile birebir, en eski açıktan bu satıra kadarki toplam.
  const kadar = (i: number) => Math.round(acik.slice(0, i + 1).reduce((t, x) => t + x.kalan, 0) * 100) / 100;
  async function fiyatKaydet() {
    const ozel: Record<string, number> = {};
    for (const [k, v] of Object.entries(fiyatlar)) {
      const x = Number(v.replace(/\./g, "").replace(",", "."));
      if (x > 0) ozel[k] = x;
    }
    await kaydet("nokta", { ...n, ozelFiyat: ozel });
  }

  const bilgiler: [string, string][] = [
    ["Bölge", n.bolge],
    ["Yetkili", n.yetkili],
    ["Telefon", n.telefon],
    ["Adres", n.adres],
    ["Ödeme", n.durum === "pesin" || n.odeme === "pesin" ? "Peşin" : `Vadeli · ${n.vadeGun} gün`],
    ["Varsayılan iskonto", n.iskonto ? `%${n.iskonto}` : ""],
    ["Sezon kapanışı", tarihYaz(n.kapanis)],
    ["Sezon açılışı", tarihYaz(n.acilis)],
    ["Tadım", tarihYaz(n.tadim)],
  ];

  return (
    <div className={s.detay}>
      <div className={s.detayBas}>
        <button type="button" className={s.ikonBtn} onClick={() => noktaAc(null)} aria-label="Geri"><ChevronLeft size={22} /></button>
        <div className={s.detayAd}>
          <h1>{n.ad}</h1>
          <span>
            <DurumEtiket d={n.durum} /> {n.no}. nokta{n.bolge ? ` · ${n.bolge}` : ""}
          </span>
        </div>
        <button type="button" className={s.ikonBtn} onClick={() => ac({ t: "nokta", kayit: n })} aria-label="Düzenle"><Pencil size={19} /></button>
      </div>

      <div className={s.detayIc}>
        <div className={s.eylemSira}>
          <a className={`${s.eylem} ${!tel ? s.pasifEylem : ""}`} href={tel ? `tel:${tel}` : undefined} aria-disabled={!tel} onClick={(e) => !tel && (e.preventDefault(), ac({ t: "nokta", kayit: n }))}>
            <Phone size={19} /> Ara
          </a>
          <a className={`${s.eylem} ${!tel ? s.pasifEylem : ""}`} href={tel ? waLink(n.telefon) : undefined} target="_blank" rel="noopener noreferrer" onClick={(e) => !tel && (e.preventDefault(), ac({ t: "nokta", kayit: n }))}>
            <MessageCircle size={19} /> WhatsApp
          </a>
          <button type="button" className={s.eylem} onClick={() => ac({ t: "satis", noktaId: n.id })}><Receipt size={19} /> Satış</button>
          <button type="button" className={s.eylem} onClick={() => ac({ t: "tahsilat", noktaId: n.id, tutar: c.bakiye > 0 ? c.bakiye : undefined })}><HandCoins size={19} /> Tahsilat</button>
          <button type="button" className={s.eylem} onClick={() => ac({ t: "gorusme", noktaId: n.id })}><NotebookPen size={19} /> Not</button>
        </div>

        <SezonKart n={n} />

        <div className={s.bakiyeKart}>
          <MahzenDesen />
          <div>
            <span>Bakiye</span>
            <b>{tl(c.bakiye)}</b>
            {c.geciken ? <small className={s.uyariYazi}><AlertTriangle size={14} /> {tl(c.geciken)} vadesi geçti</small> : <small>{c.bakiye > 0 ? "Vadesi geçen yok" : c.bakiye < 0 ? "Fazla ödeme (avans)" : "Hesap kapalı"}</small>}
          </div>
          <dl>
            <div><dt>Toplam satış</dt><dd>{tl(c.satis)}</dd></div>
            <div><dt>Toplam tahsilat</dt><dd>{tl(c.tahsilat)}</dd></div>
            <div><dt>Ödeme alışkanlığı</dt><dd>{c.odemeGun === null ? "—" : `ort. ${c.odemeGun} gün`}</dd></div>
            <div><dt>Risk</dt><dd>{c.risk === "yok" ? "—" : c.risk === "dusuk" ? RISK_AD[c.risk] : `${RISK_AD[c.risk]} · ${c.riskNeden}`}</dd></div>
          </dl>
        </div>

        {n.not ? <p className={s.notKutu}>{n.not}</p> : null}

        <div className={s.sekmeler} role="tablist">
          {([["hesap", "Hesap"], ["gorusme", `Notlar${notlar.length ? ` ${notlar.length}` : ""}`], ["fiyat", "Fiyatlar"], ["bilgi", "Bilgi"]] as const).map(([k, a]) => (
            <button key={k} type="button" role="tab" aria-selected={sekme === k} className={sekme === k ? s.sekmeSecili : ""} onClick={() => setSekme(k)}>{a}</button>
          ))}
        </div>

        {sekme === "hesap" ? (
          <section>
            {satirlar.length ? (
              <>
                <div className={s.dugmeSira}>
                  <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "ekstre", noktaId: n.id })}><FileText size={16} /> Ekstre</button>
                  {c.bakiye > 0 ? <HatirlatBtn n={n} c={c} sinif={s.ikinciBtn} metin="Hatırlat" /> : null}
                </div>
                {c.bakiye > 0 ? (
                  <div className={s.kart}>
                    <div className={s.kartBas}>
                      <h2><i className={s.baslikIkon}><HandCoins size={15} /></i>Açık satışlar</h2>
                      <span className={s.soluk}>{acik.length}</span>
                    </div>
                    <YasOzet yas={c.yas} />
                    <ul className={s.satirListe}>
                      {acik.map(({ h, kalan }, i) => {
                        const v = h.vade || h.tarih;
                        const gec = v < bugun ? gunFarki(v, bugun) : 0;
                        return (
                          <li key={h.id} className={s.olaySatir}>
                            <button type="button" className={s.satir} onClick={() => ac({ t: "satis", kayit: h })}>
                              <span className={`${s.tarihKutu} ${gec ? s.tarihGecti : ""}`}>
                                <b>{Number(v.slice(8, 10))}</b>
                                <small>{tarihYaz(v, false).split(" ")[1]}</small>
                              </span>
                              <span className={s.satirAna}>
                                <b>{tarihYaz(h.tarih)} satışı{h.belgeNo ? ` · ${h.belgeNo}` : ""}</b>
                                <small>{gec ? <span className={s.kirmizi}>{gec} gün gecikti</span> : `vade ${goreceli(v, bugun)}`}{kalan < h.tutar ? ` · ${tl(h.tutar)} üzerinden kalan` : ""}</small>
                              </span>
                              <b className={s.tutar}>{tl(kalan)}</b>
                            </button>
                            <button type="button" className={s.tikBtn} aria-label={`${tarihYaz(h.tarih)} satışına kadar tahsil et`} title="Buna kadar tahsil et" onClick={() => ac({ t: "tahsilat", noktaId: n.id, tutar: kadar(i) })}>
                              <HandCoins size={18} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
                <h3 className={s.listeBaslik}>Hesap hareketleri</h3>
                <ul className={s.satirListe}>
                  {satirlar.map(({ anahtar, h, bakiye, iade, borc }) => (
                    <li key={anahtar}>
                      {iade ? (
                        <button type="button" className={s.satir} onClick={() => ac({ t: "evrak", kayit: h })}>
                          <span className={`${s.hIkon} ${s.hIade}`}><Ban size={17} /></span>
                          <span className={s.satirAna}><b>Karşılıksız evrak</b><small>{tarihYaz(h.evrakTarih || h.cekVade || h.tarih)} · {tarihYaz(h.tarih)} tahsilatı borca geri yazıldı</small></span>
                          <span className={s.satirSag}><b className={s.kirmizi}>{tl(borc)}</b><small>Bakiye {tl(bakiye)}</small></span>
                        </button>
                      ) : (
                        <HareketSatir h={h} bakiye={bakiye} />
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className={s.bosNot}>Bu noktada henüz satış ya da tahsilat yok.</p>
            )}
          </section>
        ) : null}

        {sekme === "gorusme" ? (
          <section>
            <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "gorusme", noktaId: n.id })}><Plus size={16} /> Not ekle</button>
            {notlar.length ? (
              <ul className={s.notListe}>
                {notlar.map((g) => (
                  <li key={g.id}>
                    <button type="button" onClick={() => ac({ t: "gorusme", kayit: g })}>
                      <small>{tarihYaz(g.tarih)}{g.sonraki ? ` · sonraki adım ${tarihYaz(g.sonraki)}${g.tamam ? " ✓" : ""}` : ""}</small>
                      <p>{g.metin}</p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={s.bosNot}>Ziyaret ve telefon görüşmelerini buraya not al; sonraki adım tarihi ajandaya düşer.</p>
            )}
          </section>
        ) : null}

        {sekme === "fiyat" ? (
          <section>
            {urunler.length ? (
              <>
                <p className={s.ipucu}>Bu noktaya özel şişe fiyatı yazarsan satış ekranı onu kullanır. Boş bırakılan ürün liste fiyatından gider.</p>
                <ul className={s.fiyatListe}>
                  {urunler.map((u) => (
                    <li key={u.id}>
                      <span><b>{u.ad}</b><small>Liste {tl(u.fiyat)}</small></span>
                      <input className={`${s.girdi} ${s.fiyatGirdi}`} inputMode="decimal" placeholder="Özel" aria-label={`${u.ad} özel fiyat`} value={fiyatlar[u.id] || ""} onChange={(e) => setFiyatlar((f) => ({ ...f, [u.id]: e.target.value }))} />
                    </li>
                  ))}
                </ul>
                <button type="button" className={s.anaBtn} onClick={fiyatKaydet} disabled={mesgul}>Özel fiyatları kaydet</button>
              </>
            ) : (
              <div className={s.bosKutu}>
                <p>Önce ürün ve liste fiyatı ekle.</p>
                <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "urun" })}><Wine size={16} /> Ürün ekle</button>
              </div>
            )}
          </section>
        ) : null}

        {sekme === "bilgi" ? (
          <section>
            <dl className={s.bilgiListe}>
              {bilgiler.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v || <span className={s.soluk}>Yok</span>}</dd></div>
              ))}
            </dl>
            <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "nokta", kayit: n })}><Pencil size={16} /> Bilgileri düzenle</button>
          </section>
        ) : null}
      </div>
    </div>
  );
}

// ── Hareketler ──
export function Hareketler() {
  const [gorunum, setGorunum] = useState<"liste" | "rapor">("liste");
  return (
    <div className={s.ekran}>
      <div className={s.sekmeler} style={{ gridTemplateColumns: "1fr 1fr" }} role="tablist">
        {([["liste", "Hareketler"], ["rapor", "Dönem raporu"]] as const).map(([k, a]) => (
          <button key={k} type="button" role="tab" aria-selected={gorunum === k} className={gorunum === k ? s.sekmeSecili : ""} onClick={() => setGorunum(k)}>{a}</button>
        ))}
      </div>
      {gorunum === "liste" ? <HareketListesi /> : <Rapor />}
    </div>
  );
}

function HareketListesi() {
  const { veri, ac } = useMatara();
  const [tip, setTip] = useState<"hepsi" | "satis" | "tahsilat">("hepsi");
  const aylar = useMemo(() => Array.from(new Set(veri.hareketler.map((h) => h.tarih.slice(0, 7)))).sort().reverse(), [veri.hareketler]);
  const [ay, setAy] = useState("");
  const [q, setQ] = useState("");
  const nk = useMemo(() => new Map(veri.noktalar.map((n) => [n.id, n])), [veri.noktalar]);
  const liste = useMemo(() => {
    const aq = ara(q.trim());
    return veri.hareketler
      .filter((h) => tip === "hepsi" || h.tip === tip)
      .filter((h) => !ay || h.tarih.startsWith(ay))
      .filter((h) => !aq || ara(`${nk.get(h.noktaId)?.ad || ""} ${h.belgeNo} ${h.not} ${h.kalemler.map((k) => k.ad).join(" ")}`).includes(aq))
      .sort((a, b) => b.tarih.localeCompare(a.tarih) || b.olusturma - a.olusturma);
  }, [veri.hareketler, tip, ay, q, nk]);
  const satis = liste.filter((h) => h.tip === "satis").reduce((t, h) => t + h.tutar, 0);
  const tahsilat = liste.filter(gecerliTahsilat).reduce((t, h) => t + h.tutar, 0);
  const gruplar = new Map<string, Hareket[]>();
  for (const h of liste) {
    if (!gruplar.has(h.tarih)) gruplar.set(h.tarih, []);
    gruplar.get(h.tarih)!.push(h);
  }

  return (
    <>
      <div className={s.aracCubugu}>
        <label className={s.aramaKutu}>
          <Search size={18} />
          <input type="search" placeholder="Nokta, ürün, belge no ara" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Hareket ara" />
        </label>
        <select className={s.kucukSec} value={ay} onChange={(e) => setAy(e.target.value)} aria-label="Ay">
          <option value="">Tüm zamanlar</option>
          {aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}</option>)}
        </select>
      </div>
      <div className={s.filtreSerit}>
        {([["hepsi", "Hepsi"], ["satis", "Satışlar"], ["tahsilat", "Tahsilatlar"]] as const).map(([k, a]) => (
          <button key={k} type="button" className={tip === k ? s.filtreSecili : ""} onClick={() => setTip(k)}>{a}</button>
        ))}
      </div>
      <div className={s.toplamSerit}>
        <div><span>Satış</span><b>{tl(satis)}</b></div>
        <div><span>Tahsilat</span><b className={s.yesil}>{tl(tahsilat)}</b></div>
        <div><span>Fark</span><b>{tl(satis - tahsilat)}</b></div>
      </div>
      {liste.length ? (
        [...gruplar].map(([t, hs]) => (
          <section key={t} className={s.gunGrup}>
            <h3>{tarihYaz(t)}</h3>
            <ul className={s.satirListe}>
              {hs.map((h) => <li key={h.id}><HareketSatir h={h} nokta={nk.get(h.noktaId)} /></li>)}
            </ul>
          </section>
        ))
      ) : (
        <div className={s.bosKutu}>
          <p>Kayıt yok.</p>
          <div className={s.dugmeSira}>
            <button type="button" className={s.anaBtn} onClick={() => ac({ t: "satis" })}><Receipt size={17} /> Satış gir</button>
            <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "tahsilat" })}><Banknote size={17} /> Tahsilat al</button>
          </div>
        </div>
      )}
    </>
  );
}

// ── Ajanda ──
export function Ajanda() {
  const { veri, cari, bugun } = useMatara();
  const [tur, setTur] = useState<"hepsi" | "tadim" | "acilis" | "para" | "gorusme">("hepsi");
  const olaylar = useMemo(() => ajanda(veri, cari, bugun), [veri, cari, bugun]);
  const uygun = olaylar.filter((o) =>
    tur === "hepsi" ? true : tur === "para" ? o.tur === "vade" || o.tur === "cek" : o.tur === tur
  );
  const geciken = uygun.filter((o) => o.gecikti);
  const gelecek = uygun.filter((o) => !o.gecikti && o.tarih >= gunEkle(bugun, -7));
  const aylar = new Map<string, Olay[]>();
  for (const o of gelecek) {
    const a = o.tarih.slice(0, 7);
    if (!aylar.has(a)) aylar.set(a, []);
    aylar.get(a)!.push(o);
  }
  return (
    <div className={s.ekran}>
      <div className={s.filtreSerit}>
        {([["hepsi", "Hepsi"], ["tadim", "Tadımlar"], ["acilis", "Açılışlar"], ["para", "Tahsilat & çek"], ["gorusme", "Görüşmeler"]] as const).map(([k, a]) => (
          <button key={k} type="button" className={tur === k ? s.filtreSecili : ""} onClick={() => setTur(k)}>{a}</button>
        ))}
      </div>
      {geciken.length ? (
        <section className={`${s.kart} ${s.kartUyari}`}>
          <div className={s.kartBas}><h2><AlertTriangle size={18} /> Gecikenler</h2></div>
          <OlayListe olaylar={geciken} />
        </section>
      ) : null}
      {[...aylar].map(([a, os]) => (
        <section key={a} className={s.kart}>
          <div className={s.kartBas}><h2>{ayAdi(a)}</h2><span className={s.soluk}>{os.length}</span></div>
          <OlayListe olaylar={os} />
        </section>
      ))}
      {!geciken.length && !aylar.size ? <p className={s.bosNot}>Bu filtrede planlı bir şey yok.</p> : null}
    </div>
  );
}

// ── Ürünler ──
export function Urunler({ yazdirFiyat }: { yazdirFiyat: () => void }) {
  const { veri, ac } = useMatara();
  const satilan = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of veri.hareketler) for (const k of h.kalemler) if (k.urunId) m.set(k.urunId, (m.get(k.urunId) || 0) + k.adet);
    return m;
  }, [veri.hareketler]);
  const liste = [...veri.urunler].sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.ad.localeCompare(b.ad, "tr"));
  return (
    <div className={s.ekran}>
      <div className={s.dugmeSira}>
        <button type="button" className={s.anaBtn} onClick={() => ac({ t: "urun" })}><Plus size={17} /> Ürün ekle</button>
        {liste.length ? <button type="button" className={s.ikinciBtn} onClick={yazdirFiyat}><Printer size={16} /> Fiyat listesi</button> : null}
      </div>
      {liste.length ? (
        <ul className={s.urunListe}>
          {liste.map((u) => (
            <li key={u.id}>
              <button type="button" className={`${s.urunKart} ${u.aktif ? "" : s.pasifKart}`} onClick={() => ac({ t: "urun", kayit: u })}>
                <span className={`${s.sise} ${s[`s_${(u.tur || "Diğer").toLocaleLowerCase("tr").replace("ö", "o").replace("ü", "u").replace("ı", "i")}`] || ""}`} aria-hidden />
                <span className={s.satirAna}>
                  <b>{u.ad}</b>
                  <small>{[u.tur, u.hacim ? `${u.hacim} cl` : "", u.aktif ? "" : "satışta değil", satilan.get(u.id) ? `${satilan.get(u.id)} şişe satıldı` : ""].filter(Boolean).join(" · ")}</small>
                </span>
                <b className={s.tutar}>{tl(u.fiyat)}</b>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.bosKutu}>
          <p>Şarapları ve şişe fiyatlarını ekle. Satış girerken adet seçmek yeter, tutar kendiliğinden hesaplanır; noktaya özel fiyat da tanımlayabilirsin.</p>
        </div>
      )}
    </div>
  );
}
