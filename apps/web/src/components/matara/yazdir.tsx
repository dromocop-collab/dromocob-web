"use client";

// Yazdırma görünümleri (tarayıcının Yazdır / PDF olarak kaydet penceresiyle kullanılır).
// Ekranda gizlidir; @media print ile yalnız bu bölüm basılır.

import { DURUMLAR } from "@/lib/matara/tipler";
import type { Veri } from "@/lib/matara/tipler";
import type { Ctx, Yazdir } from "./baglam";
import { BOS_CARI, RISK_AD, YAS_DILIM, donemEkstre, evrakMi, tarihYaz, tl } from "./hesap";
import { donemRaporu, makbuzNo, tarihUzun, yaziyla, yontemAd } from "./alacak";
import s from "./matara.module.css";

const yuzde = (x: number | null) => (x === null ? "—" : `%${Math.round(x * 100)}`);

function aciklama(h: Veri["hareketler"][number]) {
  if (h.tip === "satis") return `Satış${h.kalemler.length ? `: ${h.kalemler.map((k) => `${k.adet} × ${k.ad}`).join(", ")}` : ""}`;
  return `Tahsilat (${yontemAd(h.yontem)}${evrakMi(h) && h.cekVade ? `, vade ${tarihYaz(h.cekVade)}` : ""})`;
}

export function YazdirmaSayfasi({ y, veri, cari, bugun }: { y: Yazdir; veri: Veri; cari: Ctx["cari"]; bugun: string }) {
  const altBilgi = `Matara Wine Cellar · ${tarihUzun(bugun)}`;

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
    const d = donemEkstre(veri.hareketler, y.id, y.bas || "", y.bit || "");
    const aralik = y.bas ? `${tarihYaz(y.bas)} – ${tarihYaz(y.bit || bugun)}` : `Tüm hareketler (${tarihYaz(y.bit || bugun)} itibarıyla)`;
    return (
      <div className={s.yazdir}>
        <h1>Hesap ekstresi</h1>
        <p className={s.yAlt}>{altBilgi}</p>
        <div className={s.yKunye}>
          <div><small>Müşteri</small><b>{n?.ad}</b>{n?.yetkili ? <span>{n.yetkili}</span> : null}{n?.telefon ? <span>{n.telefon}</span> : null}</div>
          <div><small>Dönem</small><b>{aralik}</b></div>
        </div>
        <table>
          <thead><tr><th>Tarih</th><th>Açıklama</th><th className={s.sag}>Borç</th><th className={s.sag}>Alacak</th><th className={s.sag}>Bakiye</th></tr></thead>
          <tbody>
            {y.bas ? <tr><td>{tarihYaz(y.bas)}</td><td><i>Devreden bakiye</i></td><td /><td /><td className={s.sag}>{tl(d.devir)}</td></tr> : null}
            {d.satirlar.map(({ anahtar, tarih, h, iade, borc, alacak, bakiye }) => (
              <tr key={anahtar}>
                <td>{tarihYaz(tarih)}</td>
                <td>{iade ? `Karşılıksız ${yontemAd(h.yontem).toLowerCase()} (${tarihYaz(h.tarih)} tahsilatı)` : aciklama(h)}{h.belgeNo && !iade ? ` · ${h.belgeNo}` : ""}</td>
                <td className={s.sag}>{borc ? tl(borc) : ""}</td>
                <td className={s.sag}>{alacak ? tl(alacak) : ""}</td>
                <td className={s.sag}>{tl(bakiye)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td colSpan={2}>Dönem toplamı</td><td className={s.sag}>{tl(d.borc)}</td><td className={s.sag}>{tl(d.alacak)}</td><td className={s.sag}><b>{tl(d.kapanis)}</b></td></tr>
          </tfoot>
        </table>
        <p className={s.yToplam}>Güncel bakiye: <b>{tl(c.bakiye)}</b>{c.geciken ? ` · vadesi geçen ${tl(c.geciken)}` : ""}</p>
        <div className={s.yImza}><div>Matara Wine Cellar</div><div>{n?.ad || "Müşteri"} (mutabıkız)</div></div>
      </div>
    );
  }

  if (y.t === "makbuz") {
    const h = veri.hareketler.find((x) => x.id === y.id);
    if (!h) return null;
    const n = veri.noktalar.find((x) => x.id === h.noktaId);
    const c = cari.get(h.noktaId) || BOS_CARI;
    const paylar = c.dagilim.get(h.id) || [];
    return (
      <div className={`${s.yazdir} ${s.yMakbuz}`}>
        <h1>Tahsilat makbuzu</h1>
        <p className={s.yAlt}>Matara Wine Cellar · No {makbuzNo(h)}</p>
        <div className={s.yKunye}>
          <div><small>Ödeyen</small><b>{n?.ad}</b>{n?.yetkili ? <span>{n.yetkili}</span> : null}</div>
          <div><small>Tarih</small><b>{tarihUzun(h.tarih)}</b></div>
        </div>
        <div className={s.yTutarKutu}>
          <b>{tl(h.tutar)}</b>
          <span>Yalnız {yaziyla(h.tutar)}</span>
        </div>
        <table>
          <tbody>
            <tr><th>Ödeme şekli</th><td>{yontemAd(h.yontem)}</td></tr>
            {evrakMi(h) && h.cekVade ? <tr><th>Evrak vadesi</th><td>{tarihYaz(h.cekVade)}</td></tr> : null}
            {h.belgeNo ? <tr><th>Belge no</th><td>{h.belgeNo}</td></tr> : null}
            {h.not ? <tr><th>Açıklama</th><td>{h.not}</td></tr> : null}
            {paylar.length ? (
              <tr>
                <th>Kapatılan satışlar</th>
                <td>{paylar.map((p) => {
                  const sh = veri.hareketler.find((x) => x.id === p.satisId);
                  return <div key={p.satisId}>{sh ? `${tarihYaz(sh.tarih)} satışı${sh.belgeNo ? ` (${sh.belgeNo})` : ""}` : "Satış"}: {tl(p.tutar)}</div>;
                })}</td>
              </tr>
            ) : null}
            <tr><th>Kalan bakiye</th><td>{tl(c.bakiye)}</td></tr>
          </tbody>
        </table>
        {evrakMi(h) ? <p className={s.yNot}>Çek/senet ile yapılan ödeme, evrakın vadesinde tahsil edilmesiyle kesinleşir.</p> : null}
        <div className={s.yImza}><div>Teslim alan<br />Matara Wine Cellar</div><div>Teslim eden<br />{n?.ad}</div></div>
      </div>
    );
  }

  if (y.t === "donem") {
    const r = donemRaporu(veri, y.bas, y.bit);
    return (
      <div className={s.yazdir}>
        <h1>Dönem raporu: {y.ad}</h1>
        <p className={s.yAlt}>{altBilgi} · {tarihYaz(y.bas)} – {tarihYaz(y.bit)}</p>
        <table>
          <tbody>
            <tr><th>Satış</th><td className={s.sag}>{tl(r.satis)}</td><th>Tahsilat</th><td className={s.sag}>{tl(r.tahsilat)}</td></tr>
            <tr><th>Tahsil oranı</th><td className={s.sag}>{yuzde(r.oran)}</td><th>Satılan şişe</th><td className={s.sag}>{r.sise}</td></tr>
            <tr><th>Satış adedi</th><td className={s.sag}>{r.satisSayi}</td><th>Satış yapılan nokta</th><td className={s.sag}>{r.aktifNokta}</td></tr>
          </tbody>
        </table>
        {r.urunler.length ? (
          <section>
            <h2>Ürünler</h2>
            <table>
              <thead><tr><th>Ürün</th><th className={s.sag}>Şişe</th><th className={s.sag}>Tutar</th></tr></thead>
              <tbody>{r.urunler.map((u) => <tr key={u.ad}><td>{u.ad}</td><td className={s.sag}>{u.adet}</td><td className={s.sag}>{tl(u.tutar)}</td></tr>)}</tbody>
            </table>
          </section>
        ) : null}
        {r.noktalar.length ? (
          <section>
            <h2>Noktalar</h2>
            <table>
              <thead><tr><th>Nokta</th><th>Bölge</th><th className={s.sag}>Satış</th><th className={s.sag}>Tahsilat</th></tr></thead>
              <tbody>{r.noktalar.map((x) => <tr key={x.id}><td>{x.n?.ad || "Silinmiş nokta"}</td><td>{x.n?.bolge}</td><td className={s.sag}>{tl(x.satis)}</td><td className={s.sag}>{tl(x.tahsilat)}</td></tr>)}</tbody>
            </table>
          </section>
        ) : null}
        {r.bolgeler.length ? (
          <section>
            <h2>Bölgeler</h2>
            <table>
              <thead><tr><th>Bölge</th><th className={s.sag}>Nokta</th><th className={s.sag}>Satış</th><th className={s.sag}>Tahsilat</th></tr></thead>
              <tbody>{r.bolgeler.map((b) => <tr key={b.ad}><td>{b.ad}</td><td className={s.sag}>{b.noktalar.size}</td><td className={s.sag}>{tl(b.satis)}</td><td className={s.sag}>{tl(b.tahsilat)}</td></tr>)}</tbody>
            </table>
          </section>
        ) : null}
      </div>
    );
  }

  if (y.t === "alacak") {
    const liste = veri.noktalar.map((n) => ({ n, c: cari.get(n.id) || BOS_CARI })).filter((x) => x.c.bakiye > 0).sort((a, b) => b.c.geciken - a.c.geciken || b.c.bakiye - a.c.bakiye);
    const top = liste.reduce((t, x) => t + x.c.bakiye, 0);
    const yas = [0, 1, 2, 3, 4].map((i) => liste.reduce((t, x) => t + x.c.yas[i], 0));
    return (
      <div className={s.yazdir}>
        <h1>Alacak yaşlandırma</h1>
        <p className={s.yAlt}>{altBilgi} · {liste.length} nokta · toplam {tl(top)}</p>
        <table className={s.yDar}>
          <thead><tr><th>#</th><th>Nokta</th><th className={s.sag}>Bakiye</th>{YAS_DILIM.map((d) => <th key={d} className={s.sag}>{d}</th>)}<th>Risk</th></tr></thead>
          <tbody>
            {liste.map(({ n, c }) => (
              <tr key={n.id}>
                <td>{n.no}</td>
                <td>{n.ad}{n.telefon ? <small>{n.telefon}</small> : null}</td>
                <td className={s.sag}>{tl(c.bakiye)}</td>
                {c.yas.map((v, i) => <td key={i} className={s.sag}>{v ? tl(v) : ""}</td>)}
                <td>{c.risk === "yok" ? "" : RISK_AD[c.risk]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={2}>Toplam</td><td className={s.sag}>{tl(top)}</td>{yas.map((v, i) => <td key={i} className={s.sag}>{v ? tl(v) : ""}</td>)}<td /></tr></tfoot>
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

