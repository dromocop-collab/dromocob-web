"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowUpRight, Check, MapPin, Sparkles } from "lucide-react";
import DesignQuoteButton from "@/components/studio/DesignQuoteButton";
import { SHOWCASE_PROJECTS, SHOWCASE_SECTORS, type ShowcaseSector } from "@/data/sectorShowcase";
import s from "./SectorShowcase.module.css";

type Filter = ShowcaseSector | "all";

export default function SectorShowcase() {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeId, setActiveId] = useState(SHOWCASE_PROJECTS[0].id);
  const [showBefore, setShowBefore] = useState(false);

  const visible = useMemo(
    () => (filter === "all" ? SHOWCASE_PROJECTS : SHOWCASE_PROJECTS.filter((project) => project.sector === filter)),
    [filter],
  );
  const active = visible.find((project) => project.id === activeId) || visible[0];
  const sectorLabel = SHOWCASE_SECTORS.find((sector) => sector.id === active.sector)?.label || "";

  function pickFilter(next: Filter) {
    setFilter(next);
    const first = next === "all" ? SHOWCASE_PROJECTS[0] : SHOWCASE_PROJECTS.find((project) => project.sector === next);
    if (first) setActiveId(first.id);
    setShowBefore(false);
  }

  function pickProject(id: string) {
    setActiveId(id);
    setShowBefore(false);
  }

  return (
    <section className={s.section} id="gercek-isler" aria-labelledby="gercek-isler-baslik">
      <header className={s.head}>
        <div>
          <span><Sparkles /> GERÇEK İŞLER · YAYINDA</span>
          <h2 id="gercek-isler-baslik">Sektörünüzde ne kurduğumuzu görün.</h2>
        </div>
        <p>Örnek tasarım değil; bugün müşterisine hizmet veren siteler. İşletmenin önceki durumu, ne kurduğumuz ve panelden neleri kendisinin yönettiği.</p>
      </header>

      <nav className={s.tabs} aria-label="Sektör seçin">
        <button type="button" aria-pressed={filter === "all"} className={filter === "all" ? s.tabOn : ""} onClick={() => pickFilter("all")}>Tümü</button>
        {SHOWCASE_SECTORS.map((sector) => (
          <button key={sector.id} type="button" aria-pressed={filter === sector.id} className={filter === sector.id ? s.tabOn : ""} onClick={() => pickFilter(sector.id)}>
            {sector.label}
          </button>
        ))}
      </nav>

      <article className={s.stage} style={{ "--accent": active.accent } as React.CSSProperties}>
        <div className={s.device}>
          {active.before ? (
            <div className={s.toggle} role="group" aria-label="Önce ve sonra">
              <button type="button" aria-pressed={showBefore} className={showBefore ? s.toggleOn : ""} onClick={() => setShowBefore(true)}>Önce</button>
              <button type="button" aria-pressed={!showBefore} className={!showBefore ? s.toggleOn : ""} onClick={() => setShowBefore(false)}>Sonra</button>
            </div>
          ) : null}
          <div className={s.phone}>
            <Image
              key={active.shot}
              src={active.shot}
              alt={`${active.name} sitesinin telefondaki yeni görünümü`}
              fill
              sizes="(max-width: 760px) 70vw, 300px"
              className={`${s.screen} ${showBefore && active.before ? s.screenHidden : ""}`}
            />
            {active.before ? (
              <Image
                key={active.before.shot}
                src={active.before.shot}
                alt={`${active.name}: bizden önceki ${active.before.label.toLocaleLowerCase("tr-TR")}`}
                fill
                sizes="(max-width: 760px) 70vw, 300px"
                className={`${s.screen} ${s.before} ${showBefore ? "" : s.screenHidden}`}
              />
            ) : null}
            <span className={s.screenTag}>{showBefore && active.before ? active.before.label : "Şimdi"}</span>
          </div>
        </div>

        <div className={s.copy}>
          <div className={s.meta}>
            <b>{sectorLabel}</b>
            <span><MapPin /> {active.place}</span>
            {active.ownProduct ? <em>Kendi ürünümüz</em> : null}
          </div>
          <h3>{active.name}</h3>
          <small className={s.kind}>{active.kind}</small>

          <div className={s.story}>
            <div><span>Önce</span><p>{active.need}</p></div>
            <div><span>Ne kurduk</span><p>{active.built}</p></div>
          </div>

          <ul className={s.features}>
            {active.features.map((feature) => <li key={feature}><Check /> {feature}</li>)}
          </ul>

          <p className={s.manage}><b>Panelden kendisi yönetiyor:</b> {active.manage.join(" · ")}</p>

          <div className={s.actions}>
            <a href={active.url} target="_blank" rel="noopener" className={s.live}>Canlı siteyi aç: {active.urlLabel} <ArrowUpRight /></a>
            <DesignQuoteButton brand={active.name} design={`ornek-${active.id}`} siteType={sectorLabel} label="Benzerini istiyorum" variant="card" />
          </div>
        </div>
      </article>

      <div className={s.rail} role="list" aria-label="Projeler">
        {visible.map((project) => (
          <button
            key={project.id}
            type="button"
            role="listitem"
            aria-current={project.id === active.id}
            className={project.id === active.id ? s.railOn : ""}
            style={{ "--accent": project.accent } as React.CSSProperties}
            onClick={() => pickProject(project.id)}
          >
            <span className={s.railShot}><Image src={project.shot} alt="" fill sizes="56px" /></span>
            <span><b>{project.name}</b><small>{project.place}</small></span>
          </button>
        ))}
      </div>
    </section>
  );
}
