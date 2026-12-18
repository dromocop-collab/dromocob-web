#!/usr/bin/env node
// Matara saha defteri: uçtan uca form kontrolü (YALNIZ yerel emülatöre karşı).
//
// Her formu telefon görünümünde (390 px, dokunmatik) gerçekten doldurur, kaydeder ve
// /api/matara/veri'den geri okuyarak doğrular; sonunda oluşturduğu kayıtları siler.
// Yazı alanlarına harf harf yazar: odak her tuşta başka alana kaçarsa (iPhone'da not
// girilememe hatası) kontrol düşer.
//
// Kullanım (emülatör + dev sunucu açıkken, launch.json "matara-emu" :9012):
//   MATARA_SIFRE_DOSYA=/yol/test-sifre.txt node scripts/matara-e2e.mjs
// İsteğe bağlı: MATARA_URL (varsayılan http://localhost:9012),
//   PLAYWRIGHT=/yol/node_modules/playwright/index.mjs (proje bağımlılığı değil),
//   MATARA_E2E_TARAYICI=chrome|chromium (varsayılan chrome kanalı), MATARA_E2E_EKRAN=klasör.
// Şifre dosyadan okunur, hiçbir yere yazılmaz.

import { readFileSync, mkdirSync } from "node:fs";

const URL_ = process.env.MATARA_URL || "http://localhost:9012";
const host = new URL(URL_).hostname;
if (!["localhost", "127.0.0.1", "[::1]"].includes(host) && !host.endsWith(".localhost")) {
  console.error(`Bu kontrol yalnız yerel emülatöre karşı çalışır (canlı veriye yazmaz). Verilen: ${URL_}`);
  process.exit(2);
}
const dosya = process.env.MATARA_SIFRE_DOSYA;
if (!dosya) {
  console.error("MATARA_SIFRE_DOSYA ortam değişkeni gerekli (test şifresinin olduğu dosya).");
  process.exit(2);
}
const SIFRE = readFileSync(dosya, "utf8").trim();
const pw = await import(process.env.PLAYWRIGHT || "playwright").catch(() => {
  console.error("playwright bulunamadı. PLAYWRIGHT=/yol/node_modules/playwright/index.mjs verin.");
  process.exit(2);
});
const EKRAN = process.env.MATARA_E2E_EKRAN || "";
if (EKRAN) mkdirSync(EKRAN, { recursive: true });

const ETIKET = `E2E-${Date.now().toString(36)}`;
const sonuc = [];
let hata = 0;
const olusan = { hareket: [], gorusme: [], urun: [], nokta: [] };

function adim(ad, ok, ayrinti = "") {
  sonuc.push(`${ok ? "✓" : "✗"} ${ad}${ayrinti ? ` — ${ayrinti}` : ""}`);
  if (!ok) hata++;
}

const tarayici = await pw.chromium.launch(process.env.MATARA_E2E_TARAYICI === "chromium" ? {} : { channel: "chrome" });
const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "tr-TR" });
const p = await ctx.newPage();
const konsolHata = [];
p.on("pageerror", (e) => konsolHata.push(e.message));
p.on("console", (m) => m.type() === "error" && !/401|Failed to load resource/.test(m.text()) && konsolHata.push(m.text()));

const veri = async () => (await (await p.request.get(`${URL_}/api/matara/veri`)).json()).veri;
const dialog = () => p.getByRole("dialog");
const ekran = async (ad) => EKRAN && p.screenshot({ path: `${EKRAN}/${ad}.png` });
/** Harf harf yazar; her tuştan sonra odağın aynı alanda kaldığını denetler. */
async function harfHarf(loc, metin) {
  await loc.click();
  for (const h of metin) {
    await p.keyboard.type(h);
    const ayni = await loc.evaluate((el) => document.activeElement === el);
    if (!ayni) return false;
  }
  return (await loc.inputValue()) === metin;
}
async function kaydetVeKapan() {
  const r = p.waitForResponse((x) => x.url().includes("/api/matara/islem") && x.request().method() === "POST");
  await dialog().locator('button[type="submit"]').click();
  const j = await (await r).json();
  await dialog().waitFor({ state: "detached", timeout: 5000 }).catch(() => undefined);
  return j;
}

try {
  // 1) Giriş
  await p.goto(`${URL_}/matara`);
  await p.locator('input[type="password"]').fill(SIFRE);
  await p.getByRole("button", { name: "Giriş yap" }).click();
  await p.getByText("Toplam alacak").first().waitFor({ timeout: 30000 });
  adim("Giriş", true);
  await ekran("01-ozet");

  // 2) Yeni nokta (FAB → hızlı menü)
  await p.locator('button[aria-label="Yeni kayıt"]').click();
  await dialog().getByRole("button", { name: /Yeni nokta/ }).click();
  const ad = `${ETIKET} Nokta`;
  const adOk = await harfHarf(dialog().getByLabel("İşletme adı"), ad);
  await dialog().getByLabel("Telefon").fill("0555 000 00 00");
  await dialog().getByLabel("Bölge").fill("E2E Bölge");
  await ekran("02-nokta-formu");
  const jn = await kaydetVeKapan();
  const nokta = (await veri()).noktalar.find((n) => n.ad === ad);
  if (nokta) olusan.nokta.push(nokta.id);
  adim("Nokta ekle", adOk && jn.ok && !!nokta && nokta.telefon === "0555 000 00 00" && nokta.bolge === "E2E Bölge", adOk ? "" : "yazarken odak kaçtı");

  // Kayıttan sonra nokta ayrıntısı açılır
  await p.getByRole("heading", { name: ad }).waitFor({ timeout: 5000 });

  // 3) Nokta düzenle
  await p.getByRole("button", { name: "Düzenle" }).click();
  await dialog().getByLabel("Yetkili").fill("E2E Yetkili");
  const jd = await kaydetVeKapan();
  adim("Nokta düzenle", jd.ok && (await veri()).noktalar.find((n) => n.id === nokta?.id)?.yetkili === "E2E Yetkili");

  // 4) Görüşme notu (ayrıntıdaki Not düğmesi)
  await p.getByRole("button", { name: "Not", exact: true }).click();
  const metin = "Şubatta tadım, yeni liste istedi.";
  const notOk = await harfHarf(dialog().locator("textarea"), metin);
  await ekran("03-gorusme");
  const jg = await kaydetVeKapan();
  const g = (await veri()).gorusmeler.find((x) => x.noktaId === nokta?.id && x.metin === metin);
  if (g) olusan.gorusme.push(g.id);
  adim("Görüşme notu", notOk && jg.ok && !!g, notOk ? "" : "yazarken odak kaçtı");

  // 5) Ürün (FAB → Yeni ürün)
  await p.getByRole("button", { name: "Geri" }).click();
  await p.locator('button[aria-label="Yeni kayıt"]').click();
  await dialog().getByRole("button", { name: /Yeni ürün/ }).click();
  const urunAd = `${ETIKET} Şarap`;
  const urunOk = await harfHarf(dialog().getByLabel("Ürün adı"), urunAd);
  await dialog().getByLabel(/Liste fiyatı/).fill("450");
  const ju = await kaydetVeKapan();
  const urun = (await veri()).urunler.find((u) => u.ad === urunAd);
  if (urun) olusan.urun.push(urun.id);
  adim("Ürün ekle", urunOk && ju.ok && urun?.fiyat === 450);

  // 6) Satış (nokta ayrıntısından, ürün ürün)
  await p.getByRole("button", { name: "Noktalar" }).last().click();
  await p.getByPlaceholder(/Nokta, bölge/).fill(ETIKET);
  await p.getByRole("button", { name: new RegExp(ETIKET) }).first().click();
  await p.getByRole("button", { name: "Satış", exact: true }).click();
  await dialog().getByLabel(`${urunAd} adet`).fill("2");
  await ekran("04-satis");
  const js = await kaydetVeKapan();
  const satis = (await veri()).hareketler.find((h) => h.noktaId === nokta?.id && h.tip === "satis");
  if (satis) olusan.hareket.push(satis.id);
  adim("Satış", js.ok && satis?.tutar === 900 && satis.kalemler?.[0]?.adet === 2, satis ? `tutar ${satis.tutar}` : "kayıt yok");

  // 7) Tahsilat (ayrıntıdan; tutar açık bakiyeyle dolu gelir, hangi satışa düşeceği önizlenir)
  await p.getByRole("button", { name: "Tahsilat", exact: true }).click();
  const tutarAlan = dialog().getByLabel("Tutar (₺)");
  const dolu = (await tutarAlan.inputValue()).replace(/\./g, "").replace(",", ".");
  const onizlemeOk = await dialog().getByText("kapanır").first().isVisible();
  await ekran("05-tahsilat");
  const jt = await kaydetVeKapan();
  const makbuzOk = await p.getByRole("status").getByRole("button", { name: "Makbuz" }).isVisible().catch(() => false);
  const v7 = await veri();
  const tah = v7.hareketler.find((h) => h.noktaId === nokta?.id && h.tip === "tahsilat");
  if (tah) olusan.hareket.push(tah.id);
  adim("Tahsilat", jt.ok && Number(dolu) === 900 && tah?.tutar === 900 && onizlemeOk && makbuzOk, `form ${dolu}${onizlemeOk ? "" : ", önizleme yok"}${makbuzOk ? "" : ", makbuz eylemi yok"}`);

  // 7b) Çekle tahsilat: ikinci satış (1 şişe) → çek, vadesiyle
  await p.getByRole("button", { name: "Satış", exact: true }).click();
  await dialog().getByLabel(`${urunAd} adet`).fill("1");
  await kaydetVeKapan();
  const satis2 = (await veri()).hareketler.find((h) => h.noktaId === nokta?.id && h.tip === "satis" && h.id !== satis?.id);
  if (satis2) olusan.hareket.push(satis2.id);
  await p.getByRole("button", { name: "Tahsilat", exact: true }).click();
  await dialog().getByRole("radio", { name: "Çek", exact: true }).click();
  const vade = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
  await dialog().getByLabel("Çek vadesi").fill(vade);
  await dialog().getByLabel(/Çek no/).fill("E2E 123");
  const jc = await kaydetVeKapan();
  const cek = (await veri()).hareketler.find((h) => h.noktaId === nokta?.id && h.yontem === "cek");
  if (cek) olusan.hareket.push(cek.id);
  adim("Çekle tahsilat", jc.ok && cek?.tutar === 450 && cek.cekVade === vade && !cek.evrakDurum);

  // 7c) Evrak durumu: Alacak › Çek / senet › Tahsil edildi
  await p.getByRole("button", { name: "Geri" }).click();
  await p.getByRole("button", { name: "Alacak", exact: true }).last().click();
  await p.getByRole("tab", { name: /Çek \/ senet/ }).click();
  await p.getByRole("button", { name: new RegExp(`${ETIKET} Nokta`) }).first().click();
  await dialog().getByRole("radio", { name: "Tahsil edildi", exact: true }).click();
  await ekran("06-evrak");
  const je = await kaydetVeKapan();
  const cek2 = (await veri()).hareketler.find((h) => h.id === cek?.id);
  adim("Evrak durumu", je.ok && cek2?.evrakDurum === "tahsil" && !!cek2.evrakTarih && cek2.tutar === 450 && cek2.cekVade === vade, cek2 ? `durum ${cek2.evrakDurum || "-"}` : "kayıt yok");

  // 7d) Tahsilatı düzenle: evrak durumu korunmalı (kayıt tümüyle yeniden yazılır)
  await p.getByRole("button", { name: "Noktalar", exact: true }).last().click();
  await p.getByPlaceholder(/Nokta, bölge/).fill(ETIKET);
  await p.getByRole("button", { name: new RegExp(ETIKET) }).first().click();
  await p.getByRole("button", { name: /Tahsilat · Çek/ }).first().click();
  await dialog().getByLabel("Not").fill("E2E düzenleme");
  const jdz = await kaydetVeKapan();
  const cek3 = (await veri()).hareketler.find((h) => h.id === cek?.id);
  adim("Tahsilat düzenle (evrak korunur)", jdz.ok && cek3?.not === "E2E düzenleme" && cek3.evrakDurum === "tahsil" && cek3.evrakTarih === cek2?.evrakTarih, cek3 ? `durum ${cek3.evrakDurum || "-"}` : "kayıt yok");

  // 7e) Ekstre sayfası açılır ve dönem toplamları doğru
  await p.getByRole("button", { name: "Ekstre", exact: true }).first().click();
  await dialog().getByRole("radio", { name: "Tümü", exact: true }).click();
  const ekstreMetin = await dialog().innerText();
  adim("Ekstre", /1\.350/.test(ekstreMetin) && /Bakiye\s*₺0/.test(ekstreMetin.replace(/\n/g, " ")), "satış 1.350, bakiye 0 beklenir");
  await dialog().getByRole("button", { name: "Kapat", exact: true }).click();

  // 8) Ayarlar sayfası açılıp kapanır
  await p.getByRole("button", { name: "Geri" }).click();
  await p.getByRole("button", { name: "Raporlar ve ayarlar" }).first().click();
  const ayarOk = await dialog().getByText("Çıkış yap").isVisible();
  await dialog().getByRole("button", { name: "Kapat", exact: true }).click();
  adim("Ayarlar", ayarOk);
} catch (e) {
  const m = e instanceof Error ? e.message : String(e);
  adim("Beklenmeyen hata", false, [m.split("\n")[0], m.match(/waiting for (.*)/)?.[1]].filter(Boolean).join(" — "));
  await ekran("hata");
} finally {
  // Temizlik: oluşturulan kayıtlar silinir (hareketler önce, nokta en son).
  const sil = (tur, id) => p.request.post(`${URL_}/api/matara/islem`, { data: { islem: "sil", tur, id } });
  for (const id of olusan.hareket) await sil("hareket", id);
  for (const id of olusan.gorusme) await sil("gorusme", id);
  for (const id of olusan.urun) await sil("urun", id);
  for (const id of olusan.nokta) await sil("nokta", id);
  const kalan = await veri().catch(() => null);
  const iz = kalan ? JSON.stringify(kalan).includes(ETIKET) : true;
  adim("Temizlik", !iz);
  adim("Sayfa hatası yok", konsolHata.length === 0, konsolHata.slice(0, 3).join(" | "));
  await tarayici.close();
  console.log(sonuc.join("\n"));
  console.log(hata ? `\n${hata} kontrol başarısız.` : "\nTüm formlar kaydedip geri okundu.");
  process.exit(hata ? 1 : 0);
}
