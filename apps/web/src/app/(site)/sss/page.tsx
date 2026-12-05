"use client";

import { useMemo, useState } from "react";
import ProjectStartButton from "@/components/studio/ProjectStartButton";
import { studioFaq } from "@/data/studioFaq";
import s from "./SssPage.module.css";

const ALL = "Tümü";

function normalize(value: string) {
  return value.toLocaleLowerCase("tr-TR");
}

export default function SssPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(ALL);
  const [openItems, setOpenItems] = useState<Set<string>>(new Set(["0-0"]));

  const categories = [ALL, ...studioFaq.map((section) => section.title)];
  const total = studioFaq.reduce((sum, section) => sum + section.items.length, 0);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    return studioFaq
      .map((section, index) => ({ ...section, index }))
      .filter((section) => activeCategory === ALL || section.title === activeCategory)
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => !q || normalize(item.q).includes(q) || normalize(item.a).includes(q)),
      }))
      .filter((section) => section.items.length > 0);
  }, [search, activeCategory]);

  function toggleItem(key: string) {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <main className={s.page}>
      <section className={s.heroSection}>
        <div className={s.heroShell}>
          <div className={s.heroGrid}>
            <div className={s.heroLeft}>
              <div className={s.badge}>SIKÇA SORULAN SORULAR</div>
              <h1 className={s.heroTitle}>Web sitesi yaptırmadan önce merak edilenler</h1>
              <p className={s.heroText}>Fiyat, süre, yönetim paneli, SEO ve yayın sonrası destek hakkında en çok sorulan soruların kısa cevapları.</p>
            </div>

            <div className={s.heroRight}>
              <div className={s.heroPanel}>
                <div className={s.quickStat}>
                  <div className={s.quickStatTitle}>Soru</div>
                  <div className={s.quickStatText}>{total}</div>
                </div>
                <div className={s.quickStat}>
                  <div className={s.quickStatTitle}>Konu</div>
                  <div className={s.quickStatText}>{studioFaq.length}</div>
                </div>
                <div className={s.quickStat}>
                  <div className={s.quickStatTitle}>Teklif</div>
                  <div className={s.quickStatText}>Ücretsiz</div>
                </div>
                <div className={s.quickStat}>
                  <div className={s.quickStatTitle}>Konum</div>
                  <div className={s.quickStatText}>Fethiye</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={s.contentSection}>
        <div className={s.contentShell}>
          <div className={s.searchBox}>
            <input
              type="text"
              className={s.searchInput}
              placeholder="Sorunuzu yazın: fiyat, süre, panel, SEO..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className={s.categoryTabs}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${s.categoryTab} ${activeCategory === cat ? s.categoryTabActive : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className={s.noResults}>Aradığınız soruyu bulamadık. Bize doğrudan yazın, hemen cevaplayalım.</div>
          ) : (
            filtered.map((section) => (
              <div key={section.title} className={s.faqSection}>
                <h2 className={s.faqSectionTitle}>
                  <span className={s.faqSectionIcon}>{section.icon}</span>
                  {section.title}
                </h2>

                {section.items.map((item) => {
                  const key = `${section.index}-${studioFaq[section.index].items.indexOf(item)}`;
                  const isOpen = openItems.has(key);
                  return (
                    <div key={key} className={s.faqItem}>
                      <button type="button" className={s.faqQuestion} onClick={() => toggleItem(key)} aria-expanded={isOpen}>
                        <span>{item.q}</span>
                        <span className={`${s.faqChevron} ${isOpen ? s.faqChevronOpen : ""}`}>▾</span>
                      </button>
                      {isOpen ? <div className={s.faqAnswer}>{item.a}</div> : null}
                    </div>
                  );
                })}
              </div>
            ))
          )}

          <div className={s.ctaSection}>
            <h2 className={s.ctaTitle}>Cevabını bulamadığınız bir soru mu var?</h2>
            <p className={s.ctaText}>Projenizi kısaca anlatın; size özel teklif ve yol haritasıyla dönelim.</p>
            <div className={s.ctaActions}>
              <ProjectStartButton label="Ücretsiz teklif alın" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
