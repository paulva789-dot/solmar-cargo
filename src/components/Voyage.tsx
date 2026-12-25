import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { REGIONS } from "../data";
import { useI18n } from "../i18n";
import { PORTS, elapsed } from "../lib/geo";
import { GATEWAYS, REGION_GATEWAY, demoShipment, type DemoShipment, type RegionId } from "../lib/lanes";
import { isDaylight } from "../lib/sun";
import type { OpenQuote } from "../types";
import { SeaMap } from "./MapView";
import { DayMark, SunArc } from "./SunArc";

const REF_RE = /^[A-Z0-9-]{6,20}$/;
const KEY = "sm-recent-refs";

/** Demo tracking numbers, one per stage in order (see demoShipment in lib/lanes). */
const SAMPLES = ["SM-480102", "SM-480103", "SM-480166", "SM-480101"];

function loadRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(0, 3) : [];
  } catch {
    return [];
  }
}

/** The whole journey as 0–1: two short steps on land, the crossing, then the last delivery. */
function journey(s: DemoShipment, now: number): number {
  if (s.stage === 1) return 0.05;
  if (s.stage === 2) return 0.13;
  if (s.stage === 3) return 0.18 + 0.64 * elapsed(s.departAt, s.arriveAt, now);
  return 0.95;
}

/** Hero, live map and tracker. They are one component because a tracked shipment takes over the map. */
export function Voyage({ onQuote }: { onQuote: OpenQuote }) {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [shipment, setShipment] = useState<DemoShipment | null>(null);
  const [region, setRegion] = useState<RegionId | null>(null);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const sea = useRef<HTMLDivElement | null>(null);
  const jump = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const run = useCallback((raw: string, scroll: boolean) => {
    const ref = raw.trim().toUpperCase();
    if (!REF_RE.test(ref)) {
      setError(true);
      return;
    }
    setError(false);
    setValue(ref);
    setRegion(null);
    setCopied(false);
    setNow(Date.now());
    jump.current = scroll;
    setShipment(demoShipment(ref));
    setRecent((old) => {
      const next = [ref, ...old.filter((r) => r !== ref)].slice(0, 3);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  // Bring the map into view once the page has been laid out with the new shipment.
  useEffect(() => {
    if (shipment && jump.current) sea.current?.scrollIntoView({ block: "start" });
    jump.current = false;
  }, [shipment]);

  // Shared links: ?track=ABC123456
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("track");
    if (ref) run(ref, true);
  }, [run]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(value, true);
  };

  const pick = useCallback((ref: string) => run(ref, false), [run]);

  const clear = () => {
    setShipment(null);
    setValue("");
  };

  const copy = async () => {
    if (!shipment) return;
    const url = `${window.location.origin}${window.location.pathname}?track=${encodeURIComponent(shipment.ref)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t.tracker.copyPrompt, url);
    }
  };

  const date = (ms: number) => new Date(ms).toLocaleDateString(t.locale, { month: "long", day: "numeric" });
  const f = shipment ? elapsed(shipment.departAt, shipment.arriveAt, now) : 0;
  const status = shipment
    ? shipment.stage === 3
      ? t.tracker.live(Math.round(f * 100), Math.round(shipment.route.km * (1 - f)).toLocaleString(t.locale))
      : t.tracker.stages[shipment.stage - 1]
    : "";

  return (
    <>
      <section id="home" className="sky">
        <div className="sky__sun" aria-hidden="true" />
        <div className="container sky__grid">
          <div className="sky__words">
            <h1>
              {t.hero.titleA}
              {t.hero.titleEm}
            </h1>
            <p>{t.hero.lead}</p>
          </div>
          <form className="tracker" id="track" onSubmit={submit} noValidate>
            <label htmlFor="ref">{t.tracker.title}</label>
            <div className="tracker__row">
              <input
                id="ref"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={t.tracker.placeholder}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={error}
                aria-describedby={error ? "ref-err" : undefined}
              />
              <button className="btn" type="submit">
                {t.tracker.button}
              </button>
            </div>
            {error && (
              <p id="ref-err" className="field-error" role="alert">
                {t.tracker.errorFormat}
              </p>
            )}
            <p className="tracker__try">{t.tracker.samples}</p>
            <div className="chips">
              {SAMPLES.map((ref, i) => (
                <button type="button" key={ref} onClick={() => run(ref, true)}>
                  {t.tracker.stages[i]}
                </button>
              ))}
            </div>
            {recent.length > 0 && (
              <>
                <p className="tracker__try">{t.tracker.recent}</p>
                <div className="chips">
                  {recent.map((ref) => (
                    <button type="button" key={ref} onClick={() => run(ref, true)}>
                      {ref}
                    </button>
                  ))}
                </div>
              </>
            )}
          </form>
        </div>
      </section>

      <div className="sea" ref={sea}>
        <SeaMap shipment={shipment} region={region} onPick={pick}>
          {shipment ? (
            <div className="follow" aria-live="polite">
              <p className="follow__ref">{shipment.ref}</p>
              <p className="follow__lane">
                {shipment.origin.city} → {shipment.destination.city}
              </p>
              <p>{status}</p>
              <button type="button" className="btn btn--quiet" onClick={clear}>
                {t.tracker.showAll}
              </button>
            </div>
          ) : (
            <p className="legend">
              <i aria-hidden="true" /> {t.map.legend}
            </p>
          )}
        </SeaMap>

        <div className="regions">
          <div className="container">
            <p>{t.map.hint}</p>
            <div className="regions__row" role="group" aria-label={t.map.regionsAria}>
              {REGIONS.map((r) => {
                const id = REGION_GATEWAY[r.id];
                const day = isDaylight(PORTS[id].at[0], PORTS[id].at[1], now);
                const city = GATEWAYS.find((g) => g.id === id)?.city;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={region === r.id}
                    onClick={() => {
                      clear();
                      setRegion((old) => (old === r.id ? null : r.id));
                    }}
                  >
                    <DayMark day={day} />
                    <span>
                      <b>{t.reach.regions[r.id]}</b>
                      <small>
                        {city} {new Date(now).toLocaleTimeString(t.locale, { hour: "numeric", minute: "2-digit", timeZone: r.tz })}
                        <span className="sr-only">, {day ? t.map.day : t.map.night}</span>
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {shipment && (
        <section className="section result" aria-label={t.tracker.progress}>
          <div className="container result__grid">
            <div>
              <SunArc key={shipment.ref} fraction={journey(shipment, now)} label={t.tracker.progress} valueText={status} />
              <p className="muted">{t.tracker.arc}</p>
            </div>
            <div>
              <h2>{t.tracker.eta(date(shipment.etaMs))}</h2>
              <p className="result__mode">
                {t.tracker.modes[shipment.mode]}, {shipment.origin.city} → {shipment.destination.city}
              </p>
              <ol className="stages">
                {t.tracker.stages.map((label, i) => {
                  const place = [
                    `${shipment.origin.city}, ${shipment.origin.country}`,
                    PORTS[shipment.origin.id].name,
                    t.tracker.leg(shipment.mode, shipment.origin.city, shipment.destination.city),
                    `${shipment.destination.city}, ${shipment.destination.country}`,
                  ][i];
                  const state = i + 1 < shipment.stage ? "is-done" : i + 1 === shipment.stage ? "is-now" : "";
                  return (
                    <li key={label} className={state} aria-current={state === "is-now" ? "step" : undefined}>
                      <b>{label}</b>
                      <span>{place}</span>
                      {i < shipment.stage && <time dateTime={new Date(shipment.times[i]).toISOString()}>{date(shipment.times[i])}</time>}
                    </li>
                  );
                })}
              </ol>
              <div className="result__foot">
                <button type="button" className="btn btn--line" onClick={copy}>
                  {copied ? t.tracker.copied : t.tracker.share}
                </button>
                <button type="button" className="link" onClick={() => onQuote()}>
                  {t.hero.cta}
                </button>
              </div>
              <p className="muted small">{t.tracker.demo}</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
