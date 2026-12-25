import { useEffect, useState } from "react";
import { CONTACT } from "../data";
import type { Theme } from "../hooks";
import { isLang, LANGS, useI18n } from "../i18n";
import type { OpenQuote } from "../types";
import { DayMark } from "./SunArc";

const IDS = ["home", "services", "tools", "about", "contact"] as const;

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

export function Header({ onQuote, theme, onTheme }: { onQuote: OpenQuote; theme: Theme; onTheme: () => void }) {
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>("home");

  // Mark the link of the section now under the header.
  useEffect(() => {
    const spy = () => {
      let cur: string = IDS[0];
      for (const id of IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 150) cur = id;
      }
      setCurrent(cur);
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    return () => window.removeEventListener("scroll", spy);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="header">
      <div className="container header__bar">
        <a href="#home" aria-label={t.brandAria} className="header__home">
          <Brand />
        </a>

        <nav id="nav" className={`nav ${open ? "is-open" : ""}`} aria-label={t.primaryNav}>
          {IDS.map((id) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined} onClick={() => setOpen(false)}>
              {t.nav[id]}
            </a>
          ))}
          <a className="nav__phone" href={CONTACT.phoneHref}>
            {CONTACT.phone}
          </a>
        </nav>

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
          <button className="btn btn--line header__quote" onClick={() => onQuote()}>
            {t.nav.quote}
          </button>
          <button className="icon-btn burger" aria-label={open ? t.menuClose : t.menuOpen} aria-expanded={open} aria-controls="nav" onClick={() => setOpen((v) => !v)}>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true">
              <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
