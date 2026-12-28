import { NextRequest, NextResponse } from "next/server";
import { bakimYaniti, CEREZ, denemeleriSifirla, hataliDeneme, kilitKalan, oturumGecerli, oturumUret, sifreKontrol } from "@/lib/matara/guvenlik";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const yanit = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** Oturum açık mı? */
export async function GET(req: NextRequest) {
  return yanit({ ok: await oturumGecerli(req) });
}

export async function POST(req: NextRequest) {
  try {
    const bakim = await bakimYaniti();
    if (bakim) return bakim;
    const kalan = await kilitKalan(req);
    if (kalan) return yanit({ ok: false, hata: `Çok fazla hatalı deneme. ${Math.ceil(kalan / 60)} dakika sonra tekrar deneyin.` }, 429);

    const body = (await req.json().catch(() => ({}))) as { sifre?: string; hatirla?: boolean };
    const sifre = String(body.sifre || "").slice(0, 200);
    if (!sifre) return yanit({ ok: false, hata: "Şifreyi yazın." }, 400);

    const sonuc = await sifreKontrol(sifre);
    if (sonuc === "kurulmamis") return yanit({ ok: false, hata: "Panel henüz kurulmadı: şifre tanımlanmamış." }, 503);
    if (sonuc === "yanlis") {
      await hataliDeneme(req);
      await new Promise((r) => setTimeout(r, 600));
      return yanit({ ok: false, hata: "Şifre yanlış." }, 401);
    }

    await denemeleriSifirla(req);
    const gun = body.hatirla ? 30 : 1;
    const res = yanit({ ok: true });
    res.cookies.set(CEREZ, await oturumUret(gun), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: gun * 86_400,
    });
    return res;
  } catch (e) {
    console.error("matara giris", e);
    return yanit({ ok: false, hata: "Sunucu hatası, biraz sonra tekrar deneyin." }, 500);
  }
}

/** Çıkış */
export async function DELETE() {
  const res = yanit({ ok: true });
  res.cookies.set(CEREZ, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
