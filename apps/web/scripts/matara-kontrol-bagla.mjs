// Matara saha defterini Yankare admin › Site Control Center'a bağlar (Aktif / Bakıma al / Devre dışı).
// Ortak sır burada üretilir; ekrana ve dosyaya yazılmaz, iki projenin yalnız sunucunun okuduğu kayıtlarına gider.
// Yeniden çalıştırmak sırrı yeniler, durumu değiştirmez.
//   GCLOUD_ACCOUNT=dromocop@gmail.com node scripts/matara-kontrol-bagla.mjs
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const SITE_ID = "matara-saha-defteri";
const UC = "https://cihaterdem.com/api/matara/kontrol";
const token = execFileSync("gcloud", ["auth", "print-access-token", ...(process.env.GCLOUD_ACCOUNT ? ["--account", process.env.GCLOUD_ACCOUNT] : [])], { encoding: "utf8" }).trim();
const h = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
const kok = (p) => `https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents`;
const S = (v) => ({ stringValue: v });
const simdi = { timestampValue: new Date().toISOString() };

async function yaz(proje, yol, fields) {
  const maske = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await fetch(`${kok(proje)}/${yol}?${maske}`, { method: "PATCH", headers: h, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error(`${proje}/${yol} yazılamadı: ${r.status}`);
}

const saglik = await fetch(UC).then((r) => r.json()).catch(() => null);
if (!saglik?.ok) throw new Error(`${UC} yanıt vermiyor; önce siteyi yayınlayın.`);
const varOlan = await fetch(`${kok("dromocob")}/managed_sites/${SITE_ID}`, { headers: h });
if (!varOlan.ok && varOlan.status !== 404) throw new Error(`managed_sites okunamadı: ${varOlan.status}`);

const sir = crypto.randomBytes(48).toString("hex");
await yaz("dromocob-web-edit", "matara/ayar", { kontrolSirri: S(sir), kontrolSiteId: S(SITE_ID) });
await yaz("dromocob", `managed_site_secrets/${SITE_ID}`, { secret: S(sir), controlSecret: S(sir), updatedAt: simdi });
await yaz("dromocob", `managed_sites/${SITE_ID}`, {
  name: S("Matara Wine Cellar · Saha defteri"),
  domain: S("cihaterdem.com/matara"),
  controlEndpoint: S(UC), controlUrl: S(UC), healthEndpoint: S(UC), healthUrl: S(UC),
  status: S(saglik.controlStatus), lastHealth: S("online"), lastCheckedAt: simdi, updatedAt: simdi,
  ...(varOlan.status === 404 ? { createdAt: simdi } : {}),
});
console.log(`Bağlandı: ${SITE_ID} (${saglik.controlStatus})`);
