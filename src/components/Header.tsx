import { useEffect, useState, type ReactNode } from "react";
import type { Theme } from "../hooks";
import { isLang, LANGS, useI18n } from "../i18n";
import type { OpenQuote } from "../types";
import { DayMark } from "./SunArc";

const IDS = ["home", "services", "tools", "about", "contact"] as const;
type SectionId = (typeof IDS)[number];

const ICONS: Record<SectionId, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z" />,
  services: <path d="M3 14h18l-2.500 6h-13zM7 14V9h10v5M12 9V4" />,
  tools: <path d="M6 3h12v18H6zM9 7h6M9 12h.010M12 12h.010M15 12h.010M9 16.500h.010M12 16.500h.010M15 16.500h.010" />,
  about: <path d="M15.500 8a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0zM5 20.500c.500-4.500 3.500-6.500 7-6.500s6.500 2 7 6.500" />,
  contact: <path d="M3 6h18v13H3zM3.500 6.500L12 13l8.500-6.500" />,
};

/** Half a sun on the horizon, with its reflection in the water. */
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
        <path d="M6 18a14 14 0 0128 0z" fill="var(--coral)" />
        <path d="M0 19.500h40M9 25h22M15 30.500h10" stroke="currentColor" strokeWidth="3" />
      </svg>
      SolMar
    </span>
  );
}

/** The section now under the header. */
function useCurrentSection(): SectionId {
  const [current, setCurrent] = useState<SectionId>("home");
  useEffect(() => {
    const spy = () => {
      let cur: SectionId = IDS[0];
      for (const id of IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 150) cur = id;
      }
      // The last section is too short to reach the header on a tall screen.
      const page = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) cur = IDS[IDS.length - 1];
      setCurrent(cur);
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    return () => window.removeEventListener("scroll", spy);
  }, []);
  return current;
}

/**
 * The bottom of the header is the horizon. The logo is the sun (the moon at night) standing on it in
 * the middle, with the links on both sides; a small sun rises under the section you are in.
 * On small screens the links become tabs at the bottom: icons in the sky, names in the sea.
 */
export function Header({ onQuote, theme, onTheme }: { onQuote: OpenQuote; theme: Theme; onTheme: () => void }) {
  const { t, lang, setLang } = useI18n();
  const current = useCurrentSection();
  const mark = (id: SectionId) => (current === id ? "location" : undefined);

  return (
    <>
      <header className="header">
        <div className="header__bar">
          <a href="#home" aria-label={t.brandAria} className="bigsun">
            <span>SolMar</span>
          </a>

          <div className="header__tools">
            <select value={lang} aria-label={t.language} onChange={(e) => isLang(e.target.value) && setLang(e.target.value)}>
              {LANGS.map((l) => (
                <option key={l.code} value={l.code} title={l.native}>
                  {l.label}
                </option>
              ))}
            </select>
            <button className="icon-btn" onClick={onTheme} aria-label={theme === "light" ? t.themeToDark : t.themeToLight}>
              <DayMark day={theme === "dark"} />
            </button>
          </div>

          <nav className="nav" aria-label={t.primaryNav}>
            {IDS.slice(1).map((id) => (
              <a key={id} href={`#${id}`} aria-current={mark(id)}>
                {t.nav[id]}
              </a>
            ))}
          </nav>

          <button className="btn btn--line header__quote" onClick={() => onQuote()}>
            {t.nav.quote}
          </button>
        </div>
      </header>

      <nav className="tabbar" aria-label={t.primaryNav}>
        {IDS.map((id) => (
          <a key={id} href={`#${id}`} aria-current={mark(id)}>
            <span className="tabbar__sky">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[id]}
              </svg>
            </span>
            {t.nav[id]}
          </a>
        ))}
      </nav>
    </>
  );
}
