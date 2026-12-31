/* eslint-disable */
// @ts-nocheck
// Küçük yükleyici: motoru yalnız yılbaşı gecesi, 23:55'e yaklaşınca indirir. Her yıl kendiliğinden çalışır.
// Denemek için adresin sonuna ?yilbasi=dene (12 saniye kala) ya da ?yilbasi=300 (5 dakika kala) ekle.
const SAAT = 36e5, UC = 3 * SAAT;
const PANEL = /^\/(?:[a-z]{2}\/)?(admin|yonetim|personel|panel|garson|mutfak|kasa|ortak-panel|onizleme|bayi|iskele|matara|dashboard|super-admin|onboarding|deneyim|qr|odeme-ekrani)(\/|$)/;
const ODEME = /(odeme|ödeme|checkout|sepet|cart|payment|siparis|rezervasyon|randevu|giris|login|kayit|uye)/i;

export function yilbasi({ renkler, motor }) {
  if (typeof window === "undefined" || PANEL.test(location.pathname) || window.top !== window.self) return () => {};
  let z = 0, dur, iptal = false;
  const q = new URLSearchParams(location.search).get("yilbasi"), dene = q && (q === "dene" ? 12 : Math.min(900, Math.max(3, +q || 12)));
  const s = Date.now() + UC, y = new Date(s).getUTCFullYear(), bas = Date.UTC(y, 0, 1) - UC;
  const yil = dene ? (new Date(s).getUTCMonth() > 5 ? y + 1 : y) : Date.now() - bas < 12e5 ? y : y + 1;
  const hedef = dene ? Date.now() + dene * 1000 : Date.UTC(yil, 0, 1) - UC;
  const tamEkran = () => { const a = document.activeElement; return !PANEL.test(location.pathname) && !ODEME.test(location.pathname) && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !(a && a.isContentEditable); };
  const ac = async () => { try { const m = await motor(), fark = dene ? 0 : await m.saatFarki(); if (iptal) return; const k = hedef - Date.now() - fark; const git = () => { if (!iptal && !PANEL.test(location.pathname)) dur = m.baslat({ hedef, fark, yil, renkler, dene: !!dene, tamEkran }); }; k > 3e5 ? (z = setTimeout(git, k - 3e5)) : git(); } catch { /* süs: yüklenemezse sayfa aynen çalışır */ } };
  // uzun açık kalan sekmede de yakalar; uyuyan cihaz için dakikada bir bakar
  const bak = () => { const k = hedef - Date.now(); if (k <= 33e4) return void ac(); if (k < 24 * SAAT) z = setTimeout(bak, Math.min(6e4, k - 33e4 + 50)); };
  bak();
  return () => { iptal = true; clearTimeout(z); dur?.(); };
}
