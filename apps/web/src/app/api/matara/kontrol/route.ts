import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ERISIMLER, erisimDurumu, erisimYaz, kontrolBilgisi, type Erisim } from "@/lib/matara/guvenlik";

// Yankare admin › Site Control Center'dan gelen imzalı aç / bakıma al / kapat komutu.
// Yalnız Matara panelini etkiler, cihaterdem.com'un kalanı çalışmaya devam eder.
// Bağlama: scripts/matara-kontrol-bagla.mjs (sır Firestore matara/ayar içinde).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const yanit = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** Sağlık kontrolü; açık ekranlar da bakımın başlayıp bittiğini buradan öğrenir. */
export async function GET() {
  try {
    return yanit({ ok: true, service: "Matara saha defteri", controlStatus: await erisimDurumu() });
  } catch (e) {
    console.error("matara kontrol", e);
    return yanit({ ok: false }, 503);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { sir, siteId } = await kontrolBilgisi();
    if (!sir || !siteId) return yanit({ ok: false, error: "CONTROL_AGENT_NOT_CONFIGURED" }, 503);

    const ham = await req.text();
    const gelen = req.headers.get("x-dromocob-signature") || "";
    const beklenen = createHmac("sha256", sir).update(ham).digest();
    if (!/^[a-f0-9]{64}$/i.test(gelen) || !timingSafeEqual(Buffer.from(gelen, "hex"), beklenen)) return yanit({ ok: false, error: "INVALID_SIGNATURE" }, 401);

    let k: Record<string, unknown>;
    try {
      k = JSON.parse(ham) as Record<string, unknown>;
    } catch {
      return yanit({ ok: false, error: "INVALID_JSON" }, 400);
    }
    if (k.siteId !== siteId) return yanit({ ok: false, error: "SITE_ID_MISMATCH" }, 403);
    if (!ERISIMLER.includes(k.status as Erisim)) return yanit({ ok: false, error: "INVALID_STATUS" }, 400);
    const zaman = Number(k.timestamp);
    if (!Number.isFinite(zaman) || Math.abs(Date.now() - zaman) > 60_000) return yanit({ ok: false, error: "COMMAND_EXPIRED" }, 400);
    // Aynı ya da daha eski komut yeniden uygulanmaz (tekrar gönderme saldırısı).
    if (!(await erisimYaz(k.status as Erisim, zaman))) return yanit({ ok: false, error: "REPLAY_DETECTED" }, 409);
    return yanit({ ok: true, siteId, status: k.status, commandId: k.commandId });
  } catch (e) {
    console.error("matara kontrol", e);
    return yanit({ ok: false, error: "STATE_WRITE_FAILED" }, 500);
  }
}
