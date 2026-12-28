"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Wine, Wrench } from "lucide-react";
import { MahzenDesen } from "./desen";
import s from "./matara.module.css";

type Erisim = "active" | "maintenance" | "disabled";
export const BAKIM_OLAY = "matara:bakim";
export const ACILDI_OLAY = "matara:acildi";
export const bakimBildir = (e: unknown) => window.dispatchEvent(new CustomEvent(BAKIM_OLAY, { detail: e }));

/**
 * Bakım kapısı. Uygulama kaldırılmaz, üstü örtülür: yarım kalan form bakım bitince olduğu gibi durur.
 */
export function BakimKapisi({ children }: { children: ReactNode }) {
  const [erisim, setErisim] = useState<Erisim>("active");
  const kapali = erisim !== "active";

  useEffect(() => {
    const olay = (e: Event) => setErisim((e as CustomEvent<Erisim>).detail === "disabled" ? "disabled" : "maintenance");
    window.addEventListener(BAKIM_OLAY, olay);
    return () => window.removeEventListener(BAKIM_OLAY, olay);
  }, []);

  useEffect(() => {
    let iptal = false;
    const bak = async () => {
      if (document.visibilityState !== "visible") return;
      const j = (await fetch("/api/matara/kontrol", { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as { ok?: boolean; controlStatus?: Erisim } | null;
      if (iptal || !j?.ok || !j.controlStatus) return;
      if (kapali && j.controlStatus === "active") window.dispatchEvent(new Event(ACILDI_OLAY));
      setErisim(j.controlStatus);
    };
    const t = setInterval(bak, kapali ? 15_000 : 60_000);
    document.addEventListener("visibilitychange", bak);
    return () => {
      iptal = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", bak);
    };
  }, [kapali]);

  return (
    <>
      <div style={{ display: "contents" }} inert={kapali}>{children}</div>
      {kapali ? (
        <main className={`${s.giris} ${s.bakim}`} role="alert">
          <MahzenDesen className={s.girisDesen} />
          <div className={s.girisKart}>
            <div className={`${s.marka} ${s.girisMarka}`}>
              <span className={s.markaIkon}><Wine size={26} /></span>
              <div>
                <b>Matara Wine Cellar</b>
                <span>Saha defteri</span>
              </div>
            </div>
            <h1>{erisim === "maintenance" ? "Kısa bir bakımdayız." : "Panel şu an kapalı."}</h1>
            <p className={s.bakimYazi}>
              <Wrench size={18} />
              {erisim === "maintenance" ? "Kayıtların güvende. Bakım bitince bu ekran kendiliğinden açılır, yenilemene gerek yok." : "Kayıtların duruyor. Yeniden açılması için Yankare Medya ile görüş."}
            </p>
          </div>
        </main>
      ) : null}
    </>
  );
}
