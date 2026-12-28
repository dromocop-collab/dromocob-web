"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { DurumDegisim, Gorusme, Hareket, Nokta, Tur, Urun, Veri } from "@/lib/matara/tipler";
import type { Cari } from "./hesap";
import s from "./matara.module.css";

/** Yazdırma / PDF görünümleri. */
export type Yazdir =
  | { t: "rapor" | "alacak" | "fiyat" }
  | { t: "ekstre"; id: string; bas?: string; bit?: string }
  | { t: "makbuz"; id: string }
  | { t: "donem"; bas: string; bit: string; ad: string };

export type Eylem = { ad: string; fn: () => void };

export type Panel =
  | { t: "nokta"; kayit?: Nokta }
  | { t: "satis"; kayit?: Hareket; noktaId?: string }
  | { t: "tahsilat"; kayit?: Hareket; noktaId?: string; tutar?: number }
  | { t: "gorusme"; kayit?: Gorusme; noktaId?: string }
  | { t: "urun"; kayit?: Urun }
  | { t: "ekstre"; noktaId: string }
  | { t: "durum"; noktaId: string }
  | { t: "evrak"; kayit: Hareket }
  | { t: "hizli" }
  | { t: "ayarlar" }
  | { t: "sifre" };

export type Ctx = {
  veri: Veri;
  cari: Map<string, Cari>;
  bugun: string;
  kaydet: <T>(tur: Tur, kayit: Record<string, unknown>) => Promise<T | null>;
  sil: (tur: Tur, id: string) => Promise<boolean>;
  /** Ekranda hemen değişir, arkada kaydeder; bildirimde "Geri al" çıkar. */
  durumYap: (d: DurumDegisim[], ileti: string) => Promise<void>;
  ac: (p: Panel | null) => void;
  noktaAc: (id: string | null) => void;
  mesaj: (m: string, hata?: boolean, eylem?: Eylem) => void;
  yazdir: (y: Yazdir) => void;
  mesgul: boolean;
  /** Açık form kapanma hareketinde (kayarak iniyor). */
  kapaniyor?: boolean;
};

export const MataraCtx = createContext<Ctx | null>(null);
export function useMatara() {
  const c = useContext(MataraCtx);
  if (!c) throw new Error("MataraCtx yok");
  return c;
}

/** Telefonda alttan açılan sayfa, geniş ekranda ortada pencere. */
export function Sayfa({ baslik, kapat, children, alt }: { baslik: string; kapat: () => void; children: ReactNode; alt?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const kapaniyor = useContext(MataraCtx)?.kapaniyor;
  // kapat her çizimde yeni fonksiyon geliyor; efekt yalnız açılışta çalışsın ki
  // her tuş vuruşunda odak ilk alana geri sıçramasın.
  const kapatRef = useRef(kapat);
  useEffect(() => {
    kapatRef.current = kapat;
  });
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && kapatRef.current();
    window.addEventListener("keydown", esc);
    const eski = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Otomatik odak yalnız fare/klavyeli ekranda ve yalnız yazı alanına. Dokunmatik ekranda (iPhone)
    // odak, açılır seçiciyi ya da klavyeyi kendiliğinden açıp formun üstünü kapatıyordu.
    if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
      ref.current
        ?.querySelector<HTMLElement>("input:not([type=hidden]):not([type=date]):not([type=checkbox]):not([type=radio]),textarea")
        ?.focus({ preventScroll: true });
    }
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = eski;
    };
  }, []);
  return (
    <div className={`${s.perde} ${kapaniyor ? s.kapaniyor : ""}`} onMouseDown={(e) => !kapaniyor && e.target === e.currentTarget && kapat()}>
      <div className={s.sayfa} role="dialog" aria-modal="true" aria-label={baslik} ref={ref}>
        <div className={s.sayfaBas}>
          <span className={s.tutamak} aria-hidden />
          <h2>{baslik}</h2>
          <button type="button" className={s.ikonBtn} onClick={kapat} aria-label="Kapat">
            <X size={20} />
          </button>
        </div>
        <div className={s.sayfaIc}>{children}</div>
        {alt ? <div className={s.sayfaAlt}>{alt}</div> : null}
      </div>
    </div>
  );
}

export function Alan({ etiket, children, ipucu, genis }: { etiket: string; children: ReactNode; ipucu?: string; genis?: boolean }) {
  return (
    <label className={`${s.alan} ${genis ? s.genis : ""}`}>
      <span className={s.alanAd}>{etiket}</span>
      {children}
      {ipucu ? <span className={s.ipucu}>{ipucu}</span> : null}
    </label>
  );
}

export function Secenek<T extends string>({ deger, secenekler, degis, kucuk }: { deger: T; secenekler: { id: T; ad: string }[]; degis: (v: T) => void; kucuk?: boolean }) {
  return (
    <div className={`${s.secenek} ${kucuk ? s.secenekKucuk : ""}`} role="radiogroup">
      {secenekler.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={deger === o.id} className={deger === o.id ? s.secili : ""} onClick={() => degis(o.id)}>
          {o.ad}
        </button>
      ))}
    </div>
  );
}
