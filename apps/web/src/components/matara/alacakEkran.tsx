"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle, Ban, CalendarClock, ChartColumn, CircleCheck, FileText, HandCoins, Landmark, MessageCircle, Printer, Receipt,
  Repeat2, ScrollText, Search, Share2, ShieldAlert, Wallet,
} from "lucide-react";
import { EVRAK_DURUMLARI } from "@/lib/matara/tipler";
import type { EvrakDurum, Hareket, Nokta } from "@/lib/matara/tipler";
import { Alan, Sayfa, Secenek, useMatara } from "./baglam";
import { MahzenDesen } from "./desen";
import { useSayac } from "./hareket";
import {
  BOS_CARI, RISK_AD, RISK_SIRA, YAS_DILIM, ara, ayAdi, donemEkstre, evrakDurumu, evrakMi, gunEkle, gunFarki, goreceli, tarihYaz, tl, tlKisa,
  type Cari, type Risk,
} from "./hesap";
import {
  acikSatislar, ayEkle, ayinSonu, degisim, donemRaporu, ekstreMetni, haftaninSonu, hatirlatmaMetni, paylas, planGrupla, son12Ay,
  tahsilatPlani, tarihUzun, waLink, yontemAd, type PlanOge,
} from "./alacak";
import s from "./matara.module.css";

export type AlacakGorunum = "alacak" | "takvim" | "evrak";

// ── Küçük parçalar ──
export function RiskEtiket({ r, kisa }: { r: Risk; kisa?: boolean }) {
  if (r === "yok") return null;
  return <span className={`${s.etiket} ${s[`r_${r}`]}`}>{kisa ? RISK_AD[r].replace(" risk", "") : RISK_AD[r]}</span>;
}

export function EvrakEtiket({ h }: { h: Hareket }) {
  if (!evrakMi(h)) return null;
  const d = evrakDurumu(h);
  return <span className={`${s.etiket} ${s[`e_${d}`]}`}>{EVRAK_DURUMLARI.find((x) => x.id === d)?.kisa}</span>;
}

/** Yaşlandırma çubuğu: vadesi gelmemiş → 90+ gün, yeşilden kırmızıya. */
export function YasCubugu({ yas, ince }: { yas: number[]; ince?: boolean }) {
  const top = yas.reduce((t, x) => t + x, 0);
  if (top <= 0) return null;
  return (
    <span className={`${s.yasCubuk} ${ince ? s.yasInce : ""}`} aria-hidden>
      {yas.map((x, i) => (x > 0 ? <i key={i} className={s[`y${i}`]} style={{ flexGrow: x }} /> : null))}
    </span>
  );
}

const YAS_KISA = ["Güncel", "1–30 gün", "31–60", "61–90", "90+ gün"];

export function YasOzet({ yas, secili, sec }: { yas: number[]; secili?: number | null; sec?: (i: number | null) => void }) {
  const top = yas.reduce((t, x) => t + x, 0);
  return (
    <div className={s.yasOzet}>
      <YasCubugu yas={yas} />
      <div className={s.yasListe}>
        {YAS_DILIM.map((ad, i) => {
          const ic = (
            <>
              <i className={s[`y${i}`]} />
              <span title={ad}>{YAS_KISA[i]}</span>
              <b>{tlKisa(yas[i])}</b>
              <small>{top ? `%${Math.round((yas[i] / top) * 100)}` : ""}</small>
            </>
          );
          return sec ? (
            <button key={ad} type="button" aria-pressed={secili === i} className={secili === i ? s.yasSecili : ""} disabled={!yas[i]} onClick={() => sec(secili === i ? null : i)}>
              {ic}
            </button>
          ) : (
            <div key={ad}>{ic}</div>
          );
        })}
      </div>
    </div>
  );
}

function Segment<T extends string>({ deger, degis, secenekler }: { deger: T; degis: (v: T) => void; secenekler: [T, string, number?][] }) {
  return (
    <div className={s.sekmeler} style={{ gridTemplateColumns: `repeat(${secenekler.length}, 1fr)` }} role="tablist">
      {secenekler.map(([k, a, n]) => (
        <button key={k} type="button" role="tab" aria-selected={deger === k} className={deger === k ? s.sekmeSecili : ""} onClick={() => degis(k)}>
          {a}
          {n ? <i className={s.sekmeSayi}>{n}</i> : null}
        </button>
      ))}
    </div>
  );
}

/** WhatsApp'ta hazır hatırlatma metnini açar; göndermek kullanıcıya kalır. */
export function HatirlatBtn({ n, c, sinif, metin = "Hatırlat" }: { n: Nokta; c: Cari; sinif: string; metin?: string }) {
  const { veri, bugun, ac } = useMatara();
  const link = n.telefon ? waLink(n.telefon, hatirlatmaMetni(n, c, veri, bugun)) : "";
  if (!link) {
    return (
      <button type="button" className={`${sinif} ${s.pasifEylem}`} onClick={() => ac({ t: "nokta", kayit: n })} title="Telefon ekleyin">
        <MessageCircle size={16} /> {metin}
      </button>
    );
  }
  return (
    <a className={sinif} href={link} target="_blank" rel="noopener noreferrer" title="WhatsApp'ta hazır mesajla aç (gönderme sizde)">
      <MessageCircle size={16} /> {metin}
    </a>
  );
}

// ── Alacak ekranı ──
export function Alacak({ gorunum, setGorunum }: { gorunum: AlacakGorunum; setGorunum: (g: AlacakGorunum) => void }) {
  const { veri, cari, bugun } = useMatara();
  const plan = useMemo(() => tahsilatPlani(veri, cari), [veri, cari]);
  const portfoySayi = veri.hareketler.filter((h) => evrakMi(h) && evrakDurumu(h) === "portfoy").length;
  const yakinSayi = plan.filter((o) => o.tarih <= haftaninSonu(bugun)).length;
  return (
    <div className={s.ekran}>
      <Segment deger={gorunum} degis={setGorunum} secenekler={[["alacak", "Alacaklar"], ["takvim", "Takvim", yakinSayi], ["evrak", "Çek / senet", portfoySayi]]} />
      {gorunum === "alacak" ? <Alacaklar plan={plan} takvim={() => setGorunum("takvim")} /> : null}
      {gorunum === "takvim" ? <TahsilatTakvimi plan={plan} /> : null}
      {gorunum === "evrak" ? <EvrakPortfoy /> : null}
    </div>
  );
}

function Alacaklar({ plan, takvim }: { plan: PlanOge[]; takvim: () => void }) {
  const { veri, cari, bugun, ac, noktaAc, yazdir } = useMatara();
  const [dilim, setDilim] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<"hepsi" | "geciken" | "riskli">("hepsi");
  const [q, setQ] = useState("");

  const ozet = useMemo(() => {
    const yas = [0, 0, 0, 0, 0];
    let toplam = 0, sayi = 0, agir = 0, gun = 0;
    for (const c of cari.values()) {
      if (c.bakiye > 0) {
        toplam += c.bakiye;
        sayi++;
      }
      c.yas.forEach((x: number, i: number) => (yas[i] += x));
      if (c.odemeGun !== null) {
        agir += c.satis;
        gun += c.odemeGun * c.satis;
      }
    }
    const hs = haftaninSonu(bugun);
    const topla = (f: (o: PlanOge) => boolean) => plan.filter(f).reduce((t, o) => t + o.tutar, 0);
    return {
      yas, toplam, sayi, odemeGun: agir ? Math.round(gun / agir) : null,
      bugun: topla((o) => o.tarih === bugun), hafta: topla((o) => o.tarih > bugun && o.tarih <= hs),
    };
  }, [cari, plan, bugun]);
  const sToplam = useSayac(ozet.toplam);

  const liste = useMemo(() => {
    const aq = ara(q.trim());
    return veri.noktalar
      .map((n) => ({ n, c: (cari.get(n.id) || BOS_CARI) as Cari }))
      .filter(({ c }) => c.bakiye > 0)
      .filter(({ c }) => dilim === null || c.yas[dilim] > 0)
      .filter(({ c }) => filtre === "hepsi" || (filtre === "geciken" ? c.geciken > 0 : c.risk === "yuksek" || c.risk === "orta"))
      .filter(({ n }) => !aq || ara(`${n.ad} ${n.bolge} ${n.yetkili}`).includes(aq))
      .sort((a, b) => RISK_SIRA[b.c.risk] - RISK_SIRA[a.c.risk] || b.c.geciken - a.c.geciken || b.c.bakiye - a.c.bakiye);
  }, [veri.noktalar, cari, dilim, filtre, q]);
  const riskli = veri.noktalar.filter((n) => { const r = cari.get(n.id)?.risk; return r === "yuksek" || r === "orta"; }).length;
  const gecikenSayi = veri.noktalar.filter((n) => (cari.get(n.id)?.geciken || 0) > 0).length;

  if (!ozet.toplam) {
    return (
      <div className={s.bosKutu}>
        <p><CircleCheck size={18} /> Açık alacak yok. Vadeli satış girdikçe yaşlandırma ve risk burada görünür.</p>
        <button type="button" className={s.anaBtn} onClick={() => ac({ t: "satis" })}><Receipt size={17} /> Satış gir</button>
      </div>
    );
  }

  return (
    <>
      <section className={`${s.kpi} ${s.kpiAna} ${s.alacakBas}`}>
        <MahzenDesen />
        <span className={s.kpiBaslik}><i className={s.kpiIkon}><Wallet size={15} /></i>Açık alacak</span>
        <b>{tl(sToplam)}</b>
        <small>{ozet.sayi} noktada{ozet.odemeGun !== null ? ` · noktalar ortalama ${ozet.odemeGun} günde ödüyor` : ""}</small>
        <div className={s.alacakHizli}>
          <button type="button" onClick={takvim}><span>Bugün vadeli</span><b>{tl(ozet.bugun)}</b></button>
          <button type="button" onClick={takvim}><span>Bu hafta</span><b>{tl(ozet.hafta)}</b></button>
          <button type="button" onClick={() => yazdir({ t: "alacak" })}><span>Liste</span><b><Printer size={15} /> Yazdır</b></button>
        </div>
      </section>

      <section className={s.kart}>
        <div className={s.kartBas}>
          <h2><i className={s.baslikIkon}><CalendarClock size={15} /></i>Yaşlandırma</h2>
          {dilim !== null ? <button type="button" className={s.metinBtn} onClick={() => setDilim(null)}>Filtreyi kaldır</button> : <span className={s.soluk}>gecikme günü</span>}
        </div>
        <YasOzet yas={ozet.yas} secili={dilim} sec={setDilim} />
      </section>

      <div className={s.aracCubugu}>
        <label className={s.aramaKutu}>
          <Search size={18} />
          <input type="search" placeholder="Nokta ara" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Alacaklı nokta ara" />
        </label>
      </div>
      <div className={s.filtreSerit}>
        {([["hepsi", "Hepsi", ozet.sayi], ["geciken", "Gecikenler", gecikenSayi], ["riskli", "Riskli", riskli]] as const).map(([k, a, n]) => (
          <button key={k} type="button" className={filtre === k ? s.filtreSecili : ""} onClick={() => setFiltre(k)}>
            {a} <span>{n}</span>
          </button>
        ))}
      </div>

      {liste.length ? (
        <ul className={s.alacakListe}>
          {liste.map(({ n, c }) => (
            <li key={n.id}>
              <button type="button" className={s.alacakUst} onClick={() => noktaAc(n.id)}>
                <span className={s.satirAna}>
                  <b>{n.ad}</b>
                  <small>
                    {c.geciken ? <span className={s.kirmizi}>{tl(c.geciken)} gecikmiş · {c.gecikmeGun} gün</span> : "Vadesi geçen yok"}
                    {c.odemeGun !== null ? ` · ort. ${c.odemeGun} günde öder` : ""}
                  </small>
                </span>
                <span className={s.satirSag}>
                  <b className={c.geciken ? s.kirmizi : s.tutar}>{tl(c.bakiye)}</b>
                  <RiskEtiket r={c.risk} kisa />
                </span>
              </button>
              <YasCubugu yas={c.yas} ince />
              <div className={s.alacakEylem}>
                <button type="button" onClick={() => ac({ t: "tahsilat", noktaId: n.id, tutar: c.bakiye })}><HandCoins size={16} /> Tahsil et</button>
                <HatirlatBtn n={n} c={c} sinif={s.alacakEylemBtn} />
                <button type="button" onClick={() => ac({ t: "ekstre", noktaId: n.id })}><FileText size={16} /> Ekstre</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.bosNot}><Search size={18} /> Bu filtrede alacaklı nokta yok.</p>
      )}
    </>
  );
}

// ── Tahsilat takvimi ──
function TahsilatTakvimi({ plan }: { plan: PlanOge[] }) {
  const { veri, cari, bugun, ac, noktaAc } = useMatara();
  const gruplar = useMemo(() => planGrupla(plan, bugun), [plan, bugun]);
  const nk = useMemo(() => new Map(veri.noktalar.map((n) => [n.id, n])), [veri.noktalar]);
  const topla = (f: (o: PlanOge) => boolean) => plan.filter(f).reduce((t, o) => t + o.tutar, 0);
  const otuz = gunEkle(bugun, 30);

  // Satış vadesine dokununca: o noktanın bu satışa kadarki açıkları kapanacak tutarla tahsilat açılır (FIFO ile birebir).
  function tikla(o: PlanOge) {
    if (o.tur === "evrak") return ac({ t: "evrak", kayit: o.h });
    const c = cari.get(o.noktaId) || BOS_CARI;
    const acik = acikSatislar(veri, c, o.noktaId);
    let top = 0;
    for (const a of acik) {
      top += a.kalan;
      if (a.h.id === o.h.id) break;
    }
    ac({ t: "tahsilat", noktaId: o.noktaId, tutar: Math.round(top * 100) / 100 });
  }

  if (!plan.length) return <p className={s.bosNot}><CircleCheck size={18} /> Bekleyen vade ya da portföyde çek/senet yok.</p>;

  return (
    <>
      <div className={s.toplamSerit}>
        <div><span>Vadesi geçen</span><b className={s.kirmizi}>{tl(topla((o) => o.tarih < bugun))}</b></div>
        <div><span>Bu hafta</span><b>{tl(topla((o) => o.tarih >= bugun && o.tarih <= haftaninSonu(bugun)))}</b></div>
        <div><span>30 gün içinde</span><b>{tl(topla((o) => o.tarih >= bugun && o.tarih <= otuz))}</b></div>
      </div>
      {gruplar.map((g) => (
        <section key={g.anahtar} className={`${s.kart} ${g.uyari ? s.kartUyari : ""}`}>
          <div className={s.kartBas}>
            <h2>{g.uyari ? <AlertTriangle size={17} /> : null}{g.ad}{g.alt ? <small className={s.kartAlt}>{g.alt}</small> : null}</h2>
            <b className={s.tutar}>{tl(g.toplam)}</b>
          </div>
          <ul className={s.satirListe}>
            {g.liste.map((o) => {
              const n = nk.get(o.noktaId);
              const evrak = o.tur === "evrak";
              return (
                <li key={o.anahtar} className={s.olaySatir}>
                  <button type="button" className={s.satir} onClick={() => tikla(o)}>
                    <span className={`${s.tarihKutu} ${o.tarih < bugun ? s.tarihGecti : ""} ${evrak ? s.tarihEvrak : ""}`}>
                      <b>{Number(o.tarih.slice(8, 10))}</b>
                      <small>{tarihYaz(o.tarih, false).split(" ")[1]}</small>
                    </span>
                    <span className={s.satirAna}>
                      <b>{n?.ad || "?"}</b>
                      <small>
                        <span className={`${s.olayTur} ${evrak ? s.o_cek : s.o_vade}`}>{evrak ? (o.h.yontem === "senet" ? "Senet" : "Çek") : "Satış vadesi"}</span>{" "}
                        {o.tarih < bugun ? <span className={s.kirmizi}>{gunFarki(o.tarih, bugun)} gün geçti</span> : goreceli(o.tarih, bugun)}
                        {evrak ? ` · ${o.h.belgeNo || "bankaya ver"}` : ` · ${tarihYaz(o.h.tarih)} satışı${o.h.belgeNo ? ` ${o.h.belgeNo}` : ""}`}
                      </small>
                    </span>
                    <b className={s.tutar}>{tl(o.tutar)}</b>
                  </button>
                  {!evrak && n ? (
                    <button type="button" className={s.tikBtn} aria-label={`${n.ad} ayrıntısı`} title="Nokta" onClick={() => noktaAc(n.id)}>
                      <FileText size={17} />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

// ── Çek / senet portföyü ──
function EvrakPortfoy() {
  const { veri, bugun, ac } = useMatara();
  const [durum, setDurum] = useState<EvrakDurum | "hepsi">("portfoy");
  const evraklar = useMemo(() => veri.hareketler.filter(evrakMi), [veri.hareketler]);
  const nk = useMemo(() => new Map(veri.noktalar.map((n) => [n.id, n])), [veri.noktalar]);
  const sayim = (d: EvrakDurum) => evraklar.filter((h) => evrakDurumu(h) === d);
  const portfoy = sayim("portfoy");
  const ay = bugun.slice(0, 7);
  const toplam = (l: Hareket[]) => l.reduce((t, h) => t + h.tutar, 0);
  const liste = evraklar
    .filter((h) => durum === "hepsi" || evrakDurumu(h) === durum)
    .sort((a, b) => (durum === "portfoy" ? (a.cekVade || "9").localeCompare(b.cekVade || "9") : (b.cekVade || b.tarih).localeCompare(a.cekVade || a.tarih)));
  const gruplar = new Map<string, Hareket[]>();
  for (const h of liste) {
    const k = h.cekVade ? h.cekVade.slice(0, 7) : "vadesiz";
    if (!gruplar.has(k)) gruplar.set(k, []);
    gruplar.get(k)!.push(h);
  }

  if (!evraklar.length) {
    return (
      <div className={s.bosKutu}>
        <p>Henüz çek ya da senetle tahsilat yok. Tahsilat alırken yöntem olarak çek/senet seçip vadesini yazarsan burada vade takvimi ve durum takibi (tahsil, ciro, karşılıksız) başlar.</p>
        <button type="button" className={s.ikinciBtn} onClick={() => ac({ t: "tahsilat" })}><HandCoins size={17} /> Tahsilat al</button>
      </div>
    );
  }

  return (
    <>
      <div className={s.toplamSerit}>
        <div><span>Portföyde</span><b>{tl(toplam(portfoy))}</b></div>
        <div><span>Bu ay vadeli</span><b>{tl(toplam(portfoy.filter((h) => h.cekVade.startsWith(ay))))}</b></div>
        <div><span>Karşılıksız</span><b className={sayim("karsiliksiz").length ? s.kirmizi : ""}>{tl(toplam(sayim("karsiliksiz")))}</b></div>
      </div>
      <div className={s.filtreSerit}>
        {[...EVRAK_DURUMLARI.map((d) => [d.id, d.kisa] as const), ["hepsi", "Hepsi"] as const].map(([k, a]) => {
          const n = k === "hepsi" ? evraklar.length : sayim(k).length;
          if (!n && k !== "portfoy" && k !== "hepsi") return null;
          return (
            <button key={k} type="button" className={durum === k ? s.filtreSecili : ""} onClick={() => setDurum(k)}>
              {a} <span>{n}</span>
            </button>
          );
        })}
      </div>
      {liste.length ? (
        [...gruplar].map(([k, hs]) => (
          <section key={k} className={s.kart}>
            <div className={s.kartBas}>
              <h2>{k === "vadesiz" ? "Vadesi yazılmamış" : ayAdi(k)}<small className={s.kartAlt}>{hs.length} evrak</small></h2>
              <b className={s.tutar}>{tl(toplam(hs))}</b>
            </div>
            <ul className={s.satirListe}>
              {hs.map((h) => {
                const d = evrakDurumu(h);
                const geldi = d === "portfoy" && h.cekVade && h.cekVade <= bugun;
                return (
                  <li key={h.id}>
                    <button type="button" className={s.satir} onClick={() => ac({ t: "evrak", kayit: h })}>
                      <span className={`${s.tarihKutu} ${s.tarihEvrak} ${geldi ? s.tarihGecti : ""}`}>
                        <b>{h.cekVade ? Number(h.cekVade.slice(8, 10)) : "?"}</b>
                        <small>{h.cekVade ? tarihYaz(h.cekVade, false).split(" ")[1] : ""}</small>
                      </span>
                      <span className={s.satirAna}>
                        <b>{nk.get(h.noktaId)?.ad || "?"}</b>
                        <small>
                          <EvrakEtiket h={h} />{" "}
                          {geldi ? <span className={s.kirmizi}>Vadesi geldi · durumu işaretle</span> : `${h.yontem === "senet" ? "Senet" : "Çek"}${h.belgeNo ? ` · ${h.belgeNo}` : ""} · alındı ${tarihYaz(h.tarih)}`}
                          {d === "ciro" && h.ciroKime ? ` · ${h.ciroKime}` : ""}
                        </small>
                      </span>
                      <b className={`${s.tutar} ${d === "karsiliksiz" ? s.ustuCizili : ""}`}>{tl(h.tutar)}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      ) : (
        <p className={s.bosNot}>Bu durumda evrak yok.</p>
      )}
    </>
  );
}

// ── Evrak durumu (sayfa) ──
export function EvrakFormu({ kayit }: { kayit: Hareket }) {
  const { veri, bugun, kaydet, ac } = useMatara();
  const [durum, setDurum] = useState<EvrakDurum>(evrakDurumu(kayit));
  const [tarih, setTarih] = useState(kayit.evrakTarih || (kayit.cekVade && kayit.cekVade < bugun ? kayit.cekVade : bugun));
  const [kime, setKime] = useState(kayit.ciroKime || "");
  const n = veri.noktalar.find((x) => x.id === kayit.noktaId);
  const tarihAd: Record<EvrakDurum, string> = { portfoy: "", tahsil: "Tahsil edildiği gün", ciro: "Ciro edildiği gün", karsiliksiz: "Karşılıksız çıktığı gün" };

  async function gonder(e: FormEvent) {
    e.preventDefault();
    const r = await kaydet("hareket", { ...kayit, evrakDurum: durum, evrakTarih: durum === "portfoy" ? "" : tarih, ciroKime: durum === "ciro" ? kime : "" });
    if (r) ac(null);
  }

  return (
    <Sayfa
      baslik={kayit.yontem === "senet" ? "Senet durumu" : "Çek durumu"}
      kapat={() => ac(null)}
      alt={
        <>
          <button type="button" className={s.metinBtn} onClick={() => ac({ t: "tahsilat", kayit })}>Tahsilatı aç</button>
          <button className={s.anaBtn} type="submit" form="f-evrak">Kaydet</button>
        </>
      }
    >
      <form id="f-evrak" className={s.form} onSubmit={gonder}>
        <div className={`${s.genis} ${s.evrakKart}`}>
          <span className={s.evrakIkon}>{kayit.yontem === "senet" ? <ScrollText size={20} /> : <Landmark size={20} />}</span>
          <span className={s.satirAna}>
            <b>{n?.ad}</b>
            <small>{kayit.belgeNo || (kayit.yontem === "senet" ? "Senet" : "Çek")} · alındı {tarihYaz(kayit.tarih)}{kayit.cekVade ? ` · vade ${tarihUzun(kayit.cekVade)}` : ""}</small>
          </span>
          <b className={s.tutar}>{tl(kayit.tutar)}</b>
        </div>
        <Alan etiket="Durum" genis>
          <Secenek deger={durum} degis={setDurum} secenekler={EVRAK_DURUMLARI.map((d) => ({ id: d.id, ad: d.kisa }))} />
        </Alan>
        {durum !== "portfoy" ? (
          <Alan etiket={tarihAd[durum]}>
            <input type="date" className={s.girdi} value={tarih} onChange={(e) => setTarih(e.target.value)} required />
          </Alan>
        ) : null}
        {durum === "ciro" ? (
          <Alan etiket="Kime ciro edildi">
            <input className={s.girdi} value={kime} onChange={(e) => setKime(e.target.value)} placeholder="Tedarikçi, kişi…" />
          </Alan>
        ) : null}
        {durum === "karsiliksiz" ? (
          <p className={`${s.genis} ${s.uyariKutu}`}>
            <Ban size={17} /> Tutar {n?.ad} borcuna geri yazılır: ekstrede ayrı bir satır olarak görünür, nokta yüksek riske geçer.
          </p>
        ) : null}
        {durum === "tahsil" || durum === "ciro" ? (
          <p className={`${s.genis} ${s.ipucu}`}>
            {durum === "tahsil" ? <CircleCheck size={14} /> : <Repeat2 size={14} />} Noktanın bakiyesi değişmez; evrak portföyden çıkar.
          </p>
        ) : null}
      </form>
    </Sayfa>
  );
}

// ── Nokta ekstresi (sayfa) ──
type Aralik = "ay" | "3ay" | "yil" | "hepsi" | "ozel";

export function EkstreFormu({ noktaId }: { noktaId: string }) {
  const { veri, cari, bugun, ac, yazdir, mesaj } = useMatara();
  const n = veri.noktalar.find((x) => x.id === noktaId);
  const c = cari.get(noktaId) || BOS_CARI;
  const ay = bugun.slice(0, 7);
  // Son 3 ayda hareket yoksa boş ekstre yerine tüm dökümle aç.
  const ilkBas = `${ayEkle(ay, -2)}-01`;
  const yakin = veri.hareketler.some((h) => h.noktaId === noktaId && h.tarih >= ilkBas);
  const [aralik, setAralikHam] = useState<Aralik>(yakin ? "3ay" : "hepsi");
  const [bas, setBas] = useState(yakin ? ilkBas : "");
  const [bit, setBit] = useState(bugun);
  function setAralik(a: Aralik) {
    setAralikHam(a);
    if (a === "ay") setBas(`${ay}-01`);
    if (a === "3ay") setBas(`${ayEkle(ay, -2)}-01`);
    if (a === "yil") setBas(`${ay.slice(0, 4)}-01-01`);
    if (a === "hepsi") setBas("");
    if (a !== "ozel") setBit(bugun);
  }
  const d = useMemo(() => donemEkstre(veri.hareketler, noktaId, bas, bit), [veri.hareketler, noktaId, bas, bit]);
  if (!n) return null;

  async function gonder() {
    const r = await paylas(ekstreMetni(n!, d, bas, bit, c), n!.telefon);
    if (r === "kopya") mesaj("Ekstre metni panoya kopyalandı.");
  }

  return (
    <Sayfa
      baslik={`Ekstre · ${n.ad}`}
      kapat={() => ac(null)}
      alt={
        <>
          <button type="button" className={s.ikinciBtn} onClick={gonder}>{n.telefon ? <MessageCircle size={17} /> : <Share2 size={17} />} {n.telefon ? "WhatsApp" : "Paylaş"}</button>
          <button type="button" className={s.anaBtn} onClick={() => { ac(null); yazdir({ t: "ekstre", id: noktaId, bas, bit }); }}><Printer size={17} /> Yazdır / PDF</button>
        </>
      }
    >
      <div className={s.form}>
        <Alan etiket="Dönem" genis>
          <Secenek deger={aralik} degis={setAralik} secenekler={[{ id: "ay", ad: "Bu ay" }, { id: "3ay", ad: "Son 3 ay" }, { id: "yil", ad: "Bu yıl" }, { id: "hepsi", ad: "Tümü" }, { id: "ozel", ad: "Tarih seç" }]} kucuk />
        </Alan>
        {aralik === "ozel" ? (
          <>
            <Alan etiket="Başlangıç"><input type="date" className={s.girdi} value={bas} onChange={(e) => setBas(e.target.value)} /></Alan>
            <Alan etiket="Bitiş"><input type="date" className={s.girdi} value={bit} onChange={(e) => setBit(e.target.value)} /></Alan>
          </>
        ) : null}
        <div className={`${s.genis} ${s.ekstreOzet}`}>
          <div><span>Devir</span><b>{tl(d.devir)}</b></div>
          <div><span>Satış</span><b>{tl(d.borc)}</b></div>
          <div><span>Tahsilat</span><b className={s.yesil}>{tl(d.alacak)}</b></div>
          <div><span>Bakiye</span><b>{tl(d.kapanis)}</b></div>
        </div>
        {d.satirlar.length ? (
          <ul className={`${s.genis} ${s.ekstreListe}`}>
            {bas ? <li className={s.ekstreDevir}><span>{tarihYaz(bas)}</span><span>Devir bakiyesi</span><b /><b>{tl(d.devir)}</b></li> : null}
            {d.satirlar.map((x) => (
              <li key={x.anahtar}>
                <span>{tarihYaz(x.tarih)}</span>
                <span>{x.iade ? <span className={s.kirmizi}>Karşılıksız evrak</span> : x.h.tip === "satis" ? `Satış${x.h.belgeNo ? ` · ${x.h.belgeNo}` : ""}` : `Tahsilat · ${yontemAd(x.h.yontem)}`}</span>
                <b className={x.alacak ? s.yesil : ""}>{x.alacak ? `−${tl(x.alacak)}` : tl(x.borc)}</b>
                <b>{tl(x.bakiye)}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${s.genis} ${s.bosNot}`}>Bu dönemde hareket yok.{bas ? ` Devir bakiyesi ${tl(d.devir)}.` : ""}</p>
        )}
        <p className={`${s.genis} ${s.ipucu}`}>Yazdır ekranında &quot;PDF olarak kaydet&quot;i seçip dosyayı paylaşabilirsin. WhatsApp yalnız hazır metinle açılır, göndermek sende.</p>
      </div>
    </Sayfa>
  );
}

// ── Dönem raporu ──
type Donem = "ay" | "gecen" | "3ay" | "yil" | "12ay" | "ozel";

export function Rapor() {
  const { veri, bugun, noktaAc, yazdir } = useMatara();
  const buAy = bugun.slice(0, 7);
  const [donem, setDonem] = useState<Donem>("ay");
  const [ozelAy, setOzelAy] = useState(buAy);
  const [bas, bit, ad] = useMemo((): [string, string, string] => {
    if (donem === "gecen") { const a = ayEkle(buAy, -1); return [`${a}-01`, ayinSonu(a), ayAdi(a)]; }
    if (donem === "3ay") return [`${ayEkle(buAy, -2)}-01`, ayinSonu(buAy), "Son 3 ay"];
    if (donem === "yil") return [`${buAy.slice(0, 4)}-01-01`, `${buAy.slice(0, 4)}-12-31`, `${buAy.slice(0, 4)} yılı`];
    if (donem === "12ay") return [`${ayEkle(buAy, -11)}-01`, ayinSonu(buAy), "Son 12 ay"];
    if (donem === "ozel") return [`${ozelAy}-01`, ayinSonu(ozelAy), ayAdi(ozelAy)];
    return [`${buAy}-01`, ayinSonu(buAy), ayAdi(buAy)];
  }, [donem, ozelAy, buAy]);
  const r = useMemo(() => donemRaporu(veri, bas, bit), [veri, bas, bit]);
  const grafik = useMemo(() => son12Ay(veri, buAy), [veri, buAy]);
  const enBuyuk = Math.max(1, ...grafik.map((g) => Math.max(g.satis, g.tahsilat)));
  const sSatis = useSayac(r.satis);
  const sTahsilat = useSayac(r.tahsilat);
  const oran = r.oran === null ? null : Math.round(r.oran * 100);
  const dS = degisim(r.satis, r.onceSatis);
  const dT = degisim(r.tahsilat, r.onceTahsilat);
  const enUrun = Math.max(1, ...r.urunler.map((u) => u.tutar));
  const enBolge = Math.max(1, ...r.bolgeler.map((b) => Math.max(b.satis, b.tahsilat)));
  const aylar = useMemo(() => {
    const set = new Set(grafik.map((g) => g.ay));
    for (const h of veri.hareketler) set.add(h.tarih.slice(0, 7));
    return [...set].sort().reverse();
  }, [grafik, veri.hareketler]);

  return (
    <>
      <div className={s.filtreSerit}>
        {([["ay", "Bu ay"], ["gecen", "Geçen ay"], ["3ay", "Son 3 ay"], ["yil", "Bu yıl"], ["12ay", "Son 12 ay"]] as const).map(([k, a]) => (
          <button key={k} type="button" className={donem === k ? s.filtreSecili : ""} onClick={() => setDonem(k)}>{a}</button>
        ))}
        <select className={`${s.kucukSec} ${donem === "ozel" ? s.secSecili : ""}`} value={donem === "ozel" ? ozelAy : ""} onChange={(e) => { if (e.target.value) { setOzelAy(e.target.value); setDonem("ozel"); } }} aria-label="Ay seç">
          <option value="">Ay seç…</option>
          {aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}</option>)}
        </select>
      </div>

      <section className={s.kpiIzgara}>
        <div className={`${s.kpi} ${s.kpiAna}`}>
          <MahzenDesen />
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><ChartColumn size={15} /></i>{ad} · satış</span>
          <b>{tl(sSatis)}</b>
          <small>{r.satisSayi ? `${r.satisSayi} satış · ${r.sise ? `${r.sise} şişe · ` : ""}${r.aktifNokta} nokta` : "Bu dönemde satış yok"}{dS ? ` · önceki döneme göre ${dS}` : ""}</small>
        </div>
        <div className={s.kpi}>
          <span className={s.kpiBaslik}><i className={`${s.kpiIkon} ${s.kpiIkonYesil}`}><HandCoins size={14} /></i>Tahsilat</span>
          <b className={s.yesil}>{tlKisa(sTahsilat)}</b>
          <small>{r.tahsilatSayi} tahsilat{dT ? ` · ${dT}` : ""}</small>
        </div>
        <div className={s.kpi}>
          <span className={s.kpiBaslik}><i className={`${s.kpiIkon} ${s.kpiIkonAmber}`}><ShieldAlert size={14} /></i>Tahsil oranı</span>
          <b>{oran === null ? "—" : `%${oran}`}</b>
          <span className={s.oranCubuk} aria-hidden><i style={{ width: `${Math.min(100, oran || 0)}%` }} /></span>
          <small>Tahsilat ÷ satış</small>
        </div>
        <div className={s.kpi}>
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><Receipt size={14} /></i>Ortalama satış</span>
          <b>{tlKisa(r.ortSepet)}</b>
          <small>satış başına</small>
        </div>
        <div className={s.kpi}>
          <span className={s.kpiBaslik}><i className={s.kpiIkon}><Wallet size={14} /></i>Fark</span>
          <b className={r.satis - r.tahsilat > 0 ? "" : s.yesil}>{tlKisa(r.satis - r.tahsilat)}</b>
          <small>{r.satis - r.tahsilat > 0 ? "Alacağa eklenen" : "Alacaktan düşen"}</small>
        </div>
      </section>

      <section className={s.kart}>
        <div className={s.kartBas}>
          <h2><i className={s.baslikIkon}><ChartColumn size={15} /></i>Son 12 ay</h2>
          <span className={s.grafikLejant}><i className={s.lSatis} />Satış <i className={s.lTahsilat} />Tahsilat</span>
        </div>
        <div className={s.grafik} role="img" aria-label="Son 12 ayın satış ve tahsilat grafiği">
          {grafik.map((g) => {
            const secili = g.ay >= bas.slice(0, 7) && g.ay <= bit.slice(0, 7);
            return (
              <button key={g.ay} type="button" className={`${s.grafikAy} ${secili ? s.grafikSecili : ""}`} onClick={() => { setOzelAy(g.ay); setDonem("ozel"); }} title={`${ayAdi(g.ay)}: satış ${tl(g.satis)}, tahsilat ${tl(g.tahsilat)}`}>
                <span className={s.grafikCubuklar}>
                  <i className={s.gSatis} style={{ height: `${(g.satis / enBuyuk) * 100}%` }} />
                  <i className={s.gTahsilat} style={{ height: `${(g.tahsilat / enBuyuk) * 100}%` }} />
                </span>
                <small>{ayAdi(g.ay).slice(0, 3)}</small>
              </button>
            );
          })}
        </div>
      </section>

      <div className={s.ikiSutun}>
        <section className={s.kart}>
          <div className={s.kartBas}><h2><i className={s.baslikIkon}><Receipt size={15} /></i>En çok satan ürünler</h2></div>
          {r.urunler.length ? (
            <ol className={s.siraListe}>
              {r.urunler.slice(0, 6).map((u, i) => (
                <li key={u.ad}>
                  <span className={s.sira}>{i + 1}</span>
                  <span className={s.siraAna}>
                    <b>{u.ad}</b>
                    <span className={s.oranCubuk}><i style={{ width: `${(u.tutar / enUrun) * 100}%` }} /></span>
                  </span>
                  <span className={s.satirSag}><b>{tl(u.tutar)}</b><small>{u.adet} şişe</small></span>
                </li>
              ))}
            </ol>
          ) : <p className={s.bosNot}>Ürün ürün girilmiş satış yok.</p>}
        </section>
        <section className={s.kart}>
          <div className={s.kartBas}><h2><i className={s.baslikIkon}><Wallet size={15} /></i>Noktalar</h2><span className={s.soluk}>satış · tahsilat</span></div>
          {r.noktalar.length ? (
            <ul className={s.satirListe}>
              {r.noktalar.slice(0, 6).map((x, i) => (
                <li key={x.id}>
                  <button type="button" className={s.satir} onClick={() => noktaAc(x.id)}>
                    <span className={s.sira}>{i + 1}</span>
                    <span className={s.satirAna}><b>{x.n?.ad || "?"}</b><small>{x.n?.bolge || "Bölgesiz"}{x.sise ? ` · ${x.sise} şişe` : ""}</small></span>
                    <span className={s.satirSag}><b>{tl(x.satis)}</b><small className={s.yesil}>{x.tahsilat ? `−${tl(x.tahsilat)}` : ""}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className={s.bosNot}>Bu dönemde hareket yok.</p>}
        </section>
      </div>

      <section className={s.kart}>
        <div className={s.kartBas}><h2><i className={s.baslikIkon}><CalendarClock size={15} /></i>Bölgeler</h2><span className={s.grafikLejant}><i className={s.lSatis} />Satış <i className={s.lTahsilat} />Tahsilat</span></div>
        {r.bolgeler.length ? (
          <ul className={s.bolgeListe}>
            {r.bolgeler.map((b) => (
              <li key={b.ad}>
                <span className={s.bolgeAd}><b>{b.ad}</b><small>{b.noktalar.size ? `${b.noktalar.size} nokta` : "yalnız tahsilat"}{b.satis ? ` · %${Math.round((b.tahsilat / b.satis) * 100)} tahsil` : ""}</small></span>
                <span className={s.bolgeCubuk}>
                  <i className={s.gSatis} style={{ width: `${(b.satis / enBolge) * 100}%` }} />
                  <i className={s.gTahsilat} style={{ width: `${(b.tahsilat / enBolge) * 100}%` }} />
                </span>
                <span className={s.satirSag}><b>{tlKisa(b.satis)}</b><small className={s.yesil}>{tlKisa(b.tahsilat)}</small></span>
              </li>
            ))}
          </ul>
        ) : <p className={s.bosNot}>Bu dönemde hareket yok.</p>}
        {r.yontemler.length ? (
          <div className={s.yontemSerit}>
            {r.yontemler.map((y) => <span key={y.ad}>{y.ad} <b>{tl(y.tutar)}</b></span>)}
          </div>
        ) : null}
      </section>

      <div className={s.dugmeSira}>
        <button type="button" className={s.ikinciBtn} onClick={() => yazdir({ t: "donem", bas, bit, ad })}><Printer size={16} /> Raporu yazdır / PDF</button>
      </div>
    </>
  );
}
