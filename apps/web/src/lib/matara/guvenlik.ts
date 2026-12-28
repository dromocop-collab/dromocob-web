import "server-only";
import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { adminDb } from "@/lib/firebase.admin";

// Matara paneli site yönetiminden bağımsızdır: tek şifre, imzalı httpOnly çerez.
// Şifre Firestore'da yalnız scrypt özeti olarak durur (matara/ayar). Şifre değişince
// "surum" artar ve eski oturumların hepsi geçersiz olur.

export const CEREZ = "mt_oturum";
const KILIT_DENEME = 6;
const KILIT_PENCERE_MS = 15 * 60_000;

type Ayar = {
  sifreSalt?: string;
  sifreHash?: string;
  surum?: number;
  anahtar?: string;
  tohum?: boolean;
  erisim?: Erisim;
  erisimZaman?: number;
  kontrolSirri?: string;
  kontrolSiteId?: string;
};

/** Yankare admininden yönetilen erişim (Site Control Center ile aynı adlar). */
export type Erisim = "active" | "maintenance" | "disabled";
export const ERISIMLER: Erisim[] = ["active", "maintenance", "disabled"];

const ayarRef = () => adminDb().collection("matara").doc("ayar");

let onbellek: { ayar: Ayar; zaman: number } | null = null;

export async function ayarOku(taze = false): Promise<Ayar> {
  if (!taze && onbellek && Date.now() - onbellek.zaman < 20_000) return onbellek.ayar;
  const snap = await ayarRef().get();
  const ayar = (snap.data() as Ayar) || {};
  onbellek = { ayar, zaman: Date.now() };
  return ayar;
}

export function ayarOnbellegiSil() {
  onbellek = null;
}

export async function erisimDurumu(): Promise<Erisim> {
  const e = (await ayarOku()).erisim;
  return e && ERISIMLER.includes(e) ? e : "active";
}

/** Bakımda ya da kapalıysa verilecek 503 yanıtı; açıksa null. */
export async function bakimYaniti() {
  const erisim = await erisimDurumu();
  if (erisim === "active") return null;
  return NextResponse.json(
    { ok: false, bakim: erisim, hata: erisim === "maintenance" ? "Panel bakımda, kaydedilmedi. Bakım bitince tekrar dene." : "Panel şu an kapalı." },
    { status: 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } }
  );
}

export async function kontrolBilgisi() {
  const a = await ayarOku(true);
  return { sir: a.kontrolSirri || "", siteId: a.kontrolSiteId || "" };
}

/** Yalnız son komuttan yeni olanı yazar; değilse false. */
export async function erisimYaz(erisim: Erisim, zaman: number) {
  const yazildi = await adminDb().runTransaction(async (t) => {
    const a = ((await t.get(ayarRef())).data() as Ayar) || {};
    if ((a.erisimZaman || 0) >= zaman) return false;
    t.set(ayarRef(), { erisim, erisimZaman: zaman }, { merge: true });
    return true;
  });
  ayarOnbellegiSil();
  return yazildi;
}

function ozet(sifre: string, salt: string) {
  return crypto.scryptSync(sifre.normalize("NFC"), salt, 64).toString("hex");
}

function esit(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function imzala(anahtar: string, metin: string) {
  return crypto.createHmac("sha256", anahtar).update(metin).digest("base64url");
}

export async function sifreKontrol(sifre: string): Promise<"tamam" | "yanlis" | "kurulmamis"> {
  const a = await ayarOku(true);
  if (!a.sifreHash || !a.sifreSalt) return "kurulmamis";
  return esit(ozet(sifre, a.sifreSalt), a.sifreHash) ? "tamam" : "yanlis";
}

export async function sifreAyarla(yeni: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const a = await ayarOku(true);
  await ayarRef().set(
    {
      sifreSalt: salt,
      sifreHash: ozet(yeni, salt),
      surum: (a.surum || 0) + 1,
      anahtar: a.anahtar || crypto.randomBytes(32).toString("hex"),
      sifreDegisim: Date.now(),
    },
    { merge: true }
  );
  ayarOnbellegiSil();
}

export async function oturumUret(gun: number) {
  let a = await ayarOku(true);
  if (!a.anahtar) {
    await ayarRef().set({ anahtar: crypto.randomBytes(32).toString("hex") }, { merge: true });
    a = await ayarOku(true);
  }
  const yuk = Buffer.from(JSON.stringify({ s: a.surum || 0, e: Date.now() + gun * 86_400_000 })).toString("base64url");
  return `${yuk}.${imzala(a.anahtar!, yuk)}`;
}

export async function oturumGecerli(req: NextRequest): Promise<boolean> {
  const deger = req.cookies.get(CEREZ)?.value || "";
  const [yuk, imza] = deger.split(".");
  if (!yuk || !imza) return false;
  const a = await ayarOku();
  if (!a.anahtar || !a.sifreHash) return false;
  if (!esit(imzala(a.anahtar, yuk), imza)) return false;
  try {
    const { s, e } = JSON.parse(Buffer.from(yuk, "base64url").toString("utf8")) as { s: number; e: number };
    return s === (a.surum || 0) && e > Date.now();
  } catch {
    return false;
  }
}

function ipAnahtari(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() || req.headers.get("x-real-ip") || "bilinmiyor";
  return crypto.createHash("sha256").update(`matara:${ip}`).digest("hex").slice(0, 32);
}

const denemeRef = (req: NextRequest) => adminDb().collection("matara_giris").doc(ipAnahtari(req));

/** Kilitliyse kalan saniyeyi döner, değilse 0. */
export async function kilitKalan(req: NextRequest): Promise<number> {
  const d = (await denemeRef(req).get()).data() as { sayi?: number; ilk?: number } | undefined;
  if (!d?.ilk || (d.sayi || 0) < KILIT_DENEME) return 0;
  const kalan = d.ilk + KILIT_PENCERE_MS - Date.now();
  return kalan > 0 ? Math.ceil(kalan / 1000) : 0;
}

export async function hataliDeneme(req: NextRequest) {
  const ref = denemeRef(req);
  await adminDb().runTransaction(async (t) => {
    const d = ((await t.get(ref)).data() as { sayi?: number; ilk?: number } | undefined) || {};
    const pencereBitti = !d.ilk || Date.now() - d.ilk > KILIT_PENCERE_MS;
    t.set(ref, pencereBitti ? { sayi: 1, ilk: Date.now() } : { sayi: (d.sayi || 0) + 1, ilk: d.ilk });
  });
}

export async function denemeleriSifirla(req: NextRequest) {
  await denemeRef(req).delete().catch(() => undefined);
}
