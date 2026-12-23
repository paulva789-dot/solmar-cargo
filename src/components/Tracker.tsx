import { FormEvent, useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { PORTS, elapsed } from "../lib/geo";
import { demoShipment, type DemoShipment } from "../lib/lanes";
import { ShipmentMap } from "./MapView";

const REF_RE = /^[A-Z0-9-]{6,20}$/;
const KEY = "sm-recent-refs";

/** Demo tracking numbers, one per stage (see demoShipment in lib/lanes). */
const SAMPLES: { ref: string; note: string }[] = [
  { ref: "SM-480102", note: "1/4" },
  { ref: "SM-480103", note: "2/4" },
  { ref: "SM-480100", note: "3/4" },
  { ref: "SM-480101", note: "4/4" },
];

function loadRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(0, 4) : [];
  } catch {
    return [];
  }
}

export function Tracker() {
  const { t, lang } = useI18n();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [result, setResult] = useState<DemoShipment | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Keep the live position text current while a shipment is shown.
  useEffect(() => {
    if (!result) return;
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [result]);
  const [ref, setRef] = useState("");
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [copied, setCopied] = useState(false);

  const run = (raw: string) => {
    const v = raw.trim().toUpperCase();
    if (!REF_RE.test(v)) {
      setError(true);
      setResult(null);
      return;
    }
    setError(false);
    setValue(v);
    setRef(v);
    setResult(demoShipment(v));
    setNow(Date.now());
    setCopied(false);
    const next = [v, ...recent.filter((r) => r !== v)].slice(0, 4);
    setRecent(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  // Support deep links: ?track=ABC123456
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("track");
    if (q) run(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(value);
  };

  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}?track=${encodeURIComponent(ref)}#track`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t.tracker.copyPrompt, url);
    }
  };

  const eta = result
    ? new Date(result.etaMs).toLocaleDateString(t.locale, { month: "short", day: "numeric" })
    : "";

  return (
    <div className="tracker" id="track">
      <form onSubmit={submit} noValidate>
        <label htmlFor="ref" className="tracker__label">
          {t.tracker.title}
        </label>
        <div className="tracker__row">
          <input
            id="ref"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t.tracker.placeholder}
            autoComplete="off"
            aria-invalid={error}
            aria-describedby={error ? "ref-err" : undefined}
          />
          <button className="btn btn--accent" type="submit">
            {t.tracker.button}
          </button>
        </div>
        {error && (
          <p id="ref-err" className="field-error" role="alert">
            {t.tracker.errorFormat}
          </p>
        )}
        {recent.length > 0 && !result && (
          <p className="tracker__recent">
            {t.tracker.recent}
            {recent.map((r) => (
              <button type="button" key={r} onClick={() => run(r)}>
                {r}
              </button>
            ))}
          </p>
        )}
        {!result && (
          <p className="tracker__recent tracker__samples">
            {t.tracker.samples}
            {SAMPLES.map((s) => (
              <button type="button" key={s.ref} onClick={() => run(s.ref)} title={s.note}>
                {s.ref}
              </button>
            ))}
          </p>
        )}
      </form>

      {result && (
        <div className="tracker__result" aria-live="polite" lang={lang}>
          <div className="tracker__head">
            <strong>{ref}</strong>
            <span>{t.tracker.eta(eta)}</span>
          </div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={result.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.tracker.progress}
          >
            <i style={{ width: `${result.percent}%` }} />
          </div>
          <p className="tracker__lane">
            <b>{result.origin.city}</b> → <b>{result.destination.city}</b> · {t.tracker.modes[result.mode]}
          </p>
          {result.stage === 3 && (
            <p className="tracker__live">
              <span className="lm-dot" aria-hidden="true" />{" "}
              {t.tracker.live(
                Math.round(elapsed(result.departAt, result.arriveAt, now) * 100),
                Math.round(result.route.km * (1 - elapsed(result.departAt, result.arriveAt, now))).toLocaleString(t.locale)
              )}
            </p>
          )}
          <ol className="timeline">
            {t.tracker.stages.map((label, i) => {
              const place = [
                `${result.origin.city}, ${result.origin.country}`,
                PORTS[result.origin.id].name,
                t.tracker.leg(result.mode, result.origin.city, result.destination.city),
                `${result.destination.city}, ${result.destination.country}`,
              ][i];
              const done = i < result.stage;
              return (
                <li key={label} className={done ? "is-done" : ""}>
                  <span className="timeline__dot" />
                  <div>
                    <b>{label}</b>
                    <small>
                      {place}
                      {done && (
                        <>
                          {" · "}
                          <time dateTime={new Date(result.times[i]).toISOString()}>
                            {new Date(result.times[i]).toLocaleDateString(t.locale, { month: "short", day: "numeric" })}
                          </time>
                        </>
                      )}
                    </small>
                  </div>
                </li>
              );
            })}
          </ol>
          <ShipmentMap shipment={result} />
          <div className="tracker__foot">
            <button type="button" className="link" onClick={copy}>
              {copied ? t.tracker.copied : t.tracker.share}
            </button>
            <span>{t.tracker.demo}</span>
          </div>
        </div>
      )}
    </div>
  );
}
