/**
 * cihaterdem.com, talep ve canlı sohbet için Yankare Medya (Firebase projesi "dromocob") altyapısını kullanır:
 * - Teklif formları → yankaremedya.com.tr/api/public/site-leads → Yankare › Talepler
 * - Canlı sohbet   → chat_sessions (kaynak "cihaterdem_site") → Yankare › Destek
 * Yankare tarafı yalnız https://cihaterdem.com kökenini kabul eder.
 */

export const YANKARE_URL = "https://yankaremedya.com.tr";
export const YANKARE_LEADS_URL = `${YANKARE_URL}/api/public/site-leads`;
export const YANKARE_CHAT_NOTIFY_URL = `${YANKARE_URL}/api/public/chat-notification`;
export const YANKARE_CHAT_SOURCE = "cihaterdem_site";

/** Yankare web uygulamasının herkese açık Firebase yapılandırması (servishazir.com ile aynı). */
export const YANKARE_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC65MkQLlp1XyH2A0DU8PE-hQoBgbPQ5E8",
  authDomain: "dromocob.firebaseapp.com",
  projectId: "dromocob",
  appId: "1:231085658930:web:eb17349f6ceddb6366bd2b",
};

export type SiteLead = {
  name: string;
  company?: string;
  email: string;
  phone: string;
  message?: string;
  siteType?: string;
  design?: string;
  features?: string[];
  budget?: string;
  timeline?: string;
  consent: boolean;
  /** Bot tuzağı; insan doldurmaz. */
  website?: string;
};

/** Teklif talebini Yankare'ye gönderir; başarılıysa referans kodunu döner. */
export async function sendSiteLead(lead: SiteLead): Promise<string> {
  const response = await fetch(YANKARE_LEADS_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...lead, sourcePath: typeof window === "undefined" ? "" : window.location.pathname }),
  });
  const data = (await response.json().catch(() => ({}))) as { reference?: string; error?: string };
  if (!response.ok) throw new Error(data.error || "Talep gönderilemedi. Lütfen WhatsApp'tan yazın.");
  return data.reference || "CE";
}
