import { NextRequest, NextResponse } from "next/server";
import { bakimYaniti, oturumGecerli } from "@/lib/matara/guvenlik";
import { hepsiniOku } from "@/lib/matara/depo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const h = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const bakim = await bakimYaniti();
  if (bakim) return bakim;
  if (!(await oturumGecerli(req))) return NextResponse.json({ ok: false, hata: "Oturum yok." }, { status: 401, headers: h });
  try {
    return NextResponse.json({ ok: true, veri: await hepsiniOku() }, { headers: h });
  } catch (e) {
    console.error("matara veri", e);
    return NextResponse.json({ ok: false, hata: "Veriler okunamadı." }, { status: 500, headers: h });
  }
}
