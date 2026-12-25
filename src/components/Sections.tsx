import { CONTACT, SERVICES, STATS } from "../data";
import { useI18n } from "../i18n";
import type { OpenQuote } from "../types";
import { Brand } from "./Header";
import { SunMoment } from "./SunArc";

export function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="head">
      <h2>{title}</h2>
      {lead && <p>{lead}</p>}
    </div>
  );
}

/** Six services, coloured from early light to night. */
export function Services({ onQuote }: { onQuote: OpenQuote }) {
  const { t } = useI18n();
  return (
    <section id="services" className="section">
      <div className="container">
        <SectionHead title={t.services.title} lead={t.services.lead} />
        <div className="day">
          {SERVICES.map((id) => {
            const item = t.services.items[id];
            return (
              <article key={id} className={`day__part day__part--${id}`}>
                <h3>{item.title}</h3>
                <p>{item.blurb}</p>
                <ul>
                  {item.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <button className="link" onClick={() => onQuote({ service: id })}>
                  {t.services.cta}
                  <span className="sr-only">: {item.title}</span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { t } = useI18n();
  return (
    <section id="about" className="section">
      <div className="container split">
        <div>
          <SectionHead title={t.about.title} lead={t.about.lead} />
          <dl className="figures" aria-label={t.statsAria}>
            {STATS.map((s, i) => (
              <div key={i}>
                <dd>
                  {s.value.toLocaleString(t.locale)}
                  {s.suffix}
                </dd>
                <dt>{t.statLabels[i]}</dt>
              </div>
            ))}
          </dl>
          <p className="muted small">{t.about.sample}</p>
        </div>
        <dl className="reasons">
          {t.about.why.map((w) => (
            <div key={w.title}>
              <dt>{w.title}</dt>
              <dd>{w.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Sunrise, morning, afternoon, sunset. */
const MOMENTS = [0.02, 0.3, 0.66, 0.98];

export function Process() {
  const { t } = useI18n();
  return (
    <section className="section section--sand">
      <div className="container">
        <SectionHead title={t.process.title} />
        <ol className="steps">
          {t.process.steps.map((s, i) => (
            <li key={s.title}>
              <SunMoment at={MOMENTS[i]} />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PEOPLE = ["Elena Marsh", "Kofi Mensah", "Hannah Brooks"];

export function Testimonials() {
  const { t } = useI18n();
  return (
    <section className="section">
      <div className="container">
        <SectionHead title={t.testimonials.title} />
        <div className="quotes">
          {t.testimonials.items.map((item, i) => (
            <figure key={PEOPLE[i]}>
              <blockquote>{item.quote}</blockquote>
              <figcaption>
                <b>{PEOPLE[i]}</b>, {item.place}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="muted small">{t.testimonials.sample}</p>
      </div>
    </section>
  );
}

export function Contact({ onQuote }: { onQuote: OpenQuote }) {
  const { t } = useI18n();
  const c = t.contact;
  const items: { k: string; v: string; h?: string }[] = [
    { k: c.phone, v: CONTACT.phone, h: CONTACT.phoneHref },
    { k: c.email, v: CONTACT.email, h: `mailto:${CONTACT.email}` },
    { k: c.hq, v: c.hqValue },
    { k: c.hoursLabel, v: t.hours },
  ];
  return (
    <section id="contact" className="dusk">
      <div className="dusk__sun" aria-hidden="true" />
      <div className="container dusk__grid">
        <div>
          <h2>{c.ctaTitle}</h2>
          <p>{c.ctaText}</p>
          <div className="dusk__actions">
            <button className="btn btn--deep" onClick={() => onQuote()}>
              {c.quote}
            </button>
            <a className="btn btn--line" href="#track">
              {c.track}
            </a>
          </div>
        </div>
        <dl className="contact">
          {items.map((it) => (
            <div key={it.k}>
              <dt>{it.k}</dt>
              <dd>{it.h ? <a href={it.h}>{it.v}</a> : it.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Brand />
          <p>{f.blurb}</p>
        </div>
        <nav aria-label={f.quickLinks}>
          <a href="#track">{f.track}</a>
          <a href="#services">{t.nav.services}</a>
          <a href="#tools">{t.nav.tools}</a>
          <a href="#about">{f.about}</a>
          <a href="#contact">{f.contact}</a>
        </nav>
        <p className="footer__base">
          {f.rights(new Date().getFullYear())}. {f.demo}
        </p>
      </div>
    </footer>
  );
}
