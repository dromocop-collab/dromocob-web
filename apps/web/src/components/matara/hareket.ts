"use client";

import { useEffect, useRef, useState } from "react";

// Küçük hareket kancaları. Kural: yalnız transform/opacity, "azaltılmış hareket" açıksa
// hiçbir şey beklemez, değerler hemen son haliyle görünür.

export function azHareketMi() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const yavasla = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Sayıyı önceki değerinden (ilk açılışta 0'dan) hedefe doğru sayar.
 * Sekme arka plandayken rAF durursa yedek zamanlayıcı son değeri yine de yazar.
 */
export function useSayac(hedef: number, sure = 850) {
  const [deger, setDeger] = useState(() => (azHareketMi() ? hedef : 0));
  const son = useRef(deger);

  useEffect(() => {
    const bas = son.current;
    if (bas === hedef) return;
    let kare = 0;
    let t0 = 0;
    const bitir = () => {
      cancelAnimationFrame(kare);
      son.current = hedef;
      setDeger(hedef);
    };
    if (azHareketMi()) {
      kare = requestAnimationFrame(bitir);
      return () => cancelAnimationFrame(kare);
    }
    const adim = (zaman: number) => {
      if (!t0) t0 = zaman;
      const p = Math.min(1, (zaman - t0) / sure);
      if (p >= 1) return bitir();
      const x = bas + (hedef - bas) * yavasla(p);
      son.current = x;
      setDeger(Number.isInteger(hedef) ? Math.round(x) : Math.round(x * 100) / 100);
      kare = requestAnimationFrame(adim);
    };
    kare = requestAnimationFrame(adim);
    const yedek = setTimeout(bitir, sure + 400);
    return () => {
      cancelAnimationFrame(kare);
      clearTimeout(yedek);
    };
  }, [hedef, sure]);

  return deger;
}
