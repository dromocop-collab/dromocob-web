// Matara saha defterinin giriş şifresini tanımlar / sıfırlar (Firestore matara/ayar).
// Şifre ekrana ve dosyaya yazılmaz, yalnız scrypt özeti saklanır. Tüm açık oturumlar kapanır.
//
//   Canlı:    MATARA_SIFRE='...' node scripts/matara-sifre.mjs
//             (gcloud'da dromocob-web-edit erişimi olan hesap gerekir; GCLOUD_ACCOUNT ile seçilir)
//   Emülatör: FIRESTORE_EMULATOR_HOST=127.0.0.1:8690 PROJE=demo-matara MATARA_SIFRE='...' node scripts/matara-sifre.mjs
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const sifre = process.env.MATARA_SIFRE || "";
if (sifre.length < 8) {
  console.error("MATARA_SIFRE en az 8 karakter olmalı.");
  process.exit(1);
}
const emu = process.env.FIRESTORE_EMULATOR_HOST;
const proje = process.env.PROJE || (emu ? "demo-matara" : "dromocob-web-edit");
const taban = emu
  ? `http://${emu}/v1/projects/${proje}/databases/(default)/documents`
  : `https://firestore.googleapis.com/v1/projects/${proje}/databases/(default)/documents`;
const token = emu
  ? "owner"
  : execFileSync("gcloud", ["auth", "print-access-token", ...(process.env.GCLOUD_ACCOUNT ? ["--account", process.env.GCLOUD_ACCOUNT] : [])], { encoding: "utf8" }).trim();
const h = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

const url = `${taban}/matara/ayar`;
const eski = await fetch(url, { headers: h }).then((r) => (r.ok ? r.json() : null));
const f = eski?.fields || {};
const surum = Number(f.surum?.integerValue || 0) + 1;
const anahtar = f.anahtar?.stringValue || crypto.randomBytes(32).toString("hex");
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(sifre.normalize("NFC"), salt, 64).toString("hex");

const alanlar = {
  sifreSalt: { stringValue: salt },
  sifreHash: { stringValue: hash },
  surum: { integerValue: String(surum) },
  anahtar: { stringValue: anahtar },
  sifreDegisim: { integerValue: String(Date.now()) },
};
const maske = Object.keys(alanlar).map((k) => `updateMask.fieldPaths=${k}`).join("&");
const r = await fetch(`${url}?${maske}`, { method: "PATCH", headers: h, body: JSON.stringify({ fields: alanlar }) });
if (!r.ok) {
  console.error("Yazılamadı:", r.status, await r.text());
  process.exit(1);
}
console.log(`Şifre tanımlandı (${proje}, sürüm ${surum}). Eski oturumlar kapandı.`);
