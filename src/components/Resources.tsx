import { useState } from "react";
import { INCOTERMS } from "../data";
import { useI18n } from "../i18n";
import { SectionHead } from "./Sections";

export function Industries() {
  const { t } = useI18n();
  return (
    <section className="section">
      <div className="container split">
        <SectionHead title={t.industries.title} />
        <dl className="industries">
          {t.industries.items.map((i) => (
            <div key={i.name}>
              <dt>{i.name}</dt>
              <dd>{i.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

type Filter = "all" | "any" | "sea";

export function Incoterms() {
  const { t } = useI18n();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>("FOB");
  const list = INCOTERMS.filter((i) => filter === "all" || (filter === "sea") === i.sea);
  const labels: Record<Filter, string> = { all: t.incoterms.all, any: t.incoterms.any, sea: t.incoterms.sea };

  return (
    <section className="section section--sand">
      <div className="container split">
        <div>
          <SectionHead title={t.incoterms.title} lead={t.incoterms.lead} />
          <div className="chips" role="group" aria-label={t.incoterms.filterAria}>
            {(["all", "any", "sea"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {labels[f]}
              </button>
            ))}
          </div>
        </div>
        <ul className="fold">
          {list.map((term) => {
            const text = t.incoterms.items[term.code];
            const isOpen = open === term.code;
            return (
              <li key={term.code} className={isOpen ? "is-open" : ""}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : term.code)}>
                  <b>{term.code}</b>
                  <span>{text.name}</span>
                  <small>{term.sea ? t.incoterms.sea : t.incoterms.any}</small>
                </button>
                {isOpen && (
                  <div>
                    <p>{text.summary}</p>
                    <p>
                      {t.incoterms.risk} <b>{text.risk}</b>
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Faq() {
  const { t } = useI18n();
  return (
    <section className="section">
      <div className="container split">
        <SectionHead title={t.faq.title} />
        <div className="faq">
          {t.faq.items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
