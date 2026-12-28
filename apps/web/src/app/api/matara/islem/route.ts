import { NextRequest, NextResponse } from "next/server";
import { bakimYaniti, oturumGecerli, sifreAyarla, sifreKontrol, CEREZ, oturumUret } from "@/lib/matara/guvenlik";
import { durumDegistir, kaydet, sil, TURLER } from "@/lib/matara/depo";
import type { Tur } from "@/lib/matara/tipler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const h = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const hata = (mesaj: string, status = 400) => NextResponse.json({ ok: false, hata: mesaj }, { status, headers: h });

type Istek =
  | { islem: "kaydet"; tur: Tur; kayit: Record<string, unknown> }
  | { islem: "durum"; kayitlar: unknown[] }
  | { islem: "sil"; tur: Tur; id: string }
  | { islem: "sifre"; eski: string; yeni: string };

export async function POST(req: NextRequest) {
  const bakim = await bakimYaniti();
  if (bakim) return bakim;
  if (!(await oturumGecerli(req))) return hata("Oturum süresi doldu, yeniden giriş yapın.", 401);
  // Çerez sameSite=strict; ayrıca JSON zorunlu (başka siteden form ile gönderilemez).
  if (!(req.headers.get("content-type") || "").includes("application/json")) return hata("Geçersiz istek.", 415);

  const body = (await req.json().catch(() => null)) as Istek | null;
  if (!body) return hata("Geçersiz istek.");

  try {
    if (body.islem === "sifre") {
      const yeni = String(body.yeni || "");
      if (yeni.length < 8) return hata("Yeni şifre en az 8 karakter olmalı.");
      if ((await sifreKontrol(String(body.eski || ""))) !== "tamam") return hata("Mevcut şifre yanlış.", 401);
      await sifreAyarla(yeni);
      // Diğer cihazlardaki oturumlar kapanır, bu cihaz açık kalır.
      const res = NextResponse.json({ ok: true }, { headers: h });
      res.cookies.set(CEREZ, await oturumUret(30), {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 30 * 86_400,
      });
      return res;
    }
    if (body.islem === "durum") {
      if (!Array.isArray(body.kayitlar) || !body.kayitlar.length || body.kayitlar.length > 400) return hata("Nokta seçilmedi.");
      return NextResponse.json({ ok: true, kayitlar: await durumDegistir(body.kayitlar) }, { headers: h });
    }
    if (!TURLER.includes(body.tur)) return hata("Bilinmeyen kayıt türü.");
    if (body.islem === "kaydet") {
      if (!body.kayit || typeof body.kayit !== "object") return hata("Kayıt boş.");
      return NextResponse.json({ ok: true, kayit: await kaydet(body.tur, body.kayit) }, { headers: h });
    }
    if (body.islem === "sil") {
      if (!body.id) return hata("Kayıt seçilmedi.");
      await sil(body.tur, String(body.id).slice(0, 40));
      return NextResponse.json({ ok: true }, { headers: h });
    }
    return hata("Bilinmeyen işlem.");
  } catch (e) {
    const mesaj = e instanceof Error ? e.message : "";
    console.error("matara islem", e);
    return hata(mesaj && mesaj.length < 160 ? mesaj : "İşlem kaydedilemedi.", 500);
  }
}
