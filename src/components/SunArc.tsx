import { useEffect, useState } from "react";

const R = 112;
const CX = 150;
const HORIZON = 140;

/**
 * Shipment progress drawn as one day of sun: it rises from the horizon at `fraction` 0,
 * crosses the sky, and rests on the horizon again when the cargo is about to arrive.
 */
export function SunArc({ fraction, label, valueText }: { fraction: number; label: string; valueText: string }) {
  const [f, setF] = useState(0);
  useEffect(() => {
    // Start on the horizon, then travel: the sun is seen to rise.
    const id = window.setTimeout(() => setF(fraction), 80);
    return () => window.clearTimeout(id);
  }, [fraction]);

  const part = fraction < 0.2 ? "dawn" : fraction > 0.85 ? "dusk" : "noon";
  return (
    <div
      className={`arc arc--${part}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      aria-valuetext={valueText}
    >
      <svg viewBox="0 0 300 176" aria-hidden="true">
        <clipPath id="above-horizon">
          <rect width="300" height={HORIZON} />
        </clipPath>
        <g clipPath="url(#above-horizon)">
          <path className="arc__path" d={`M${CX - R} ${HORIZON}A${R} ${R} 0 0 1 ${CX + R} ${HORIZON}`} />
          <path
            className="arc__done"
            pathLength={100}
            strokeDasharray="100 200"
            strokeDashoffset={100 - f * 100}
            d={`M${CX - R} ${HORIZON}A${R} ${R} 0 0 1 ${CX + R} ${HORIZON}`}
          />
          <g className="arc__orbit" style={{ transform: `rotate(${f * 180}deg)`, transformOrigin: `${CX}px ${HORIZON}px` }}>
            <circle className="arc__sun" cx={CX - R} cy={HORIZON} r="24" />
          </g>
        </g>
        <rect className="arc__sea" y={HORIZON} width="300" height="36" />
        <path className="arc__waves" d="M18 153q8-5 16 0t16 0M92 163q8-5 16 0t16 0M166 152q8-5 16 0t16 0M232 163q8-5 16 0t16 0" />
      </svg>
    </div>
  );
}

/** Four fixed moments of the same day, used for the steps of a shipment. */
export function SunMoment({ at }: { at: number }) {
  const angle = Math.PI * (1 - at);
  return (
    <svg className="moment" viewBox="0 0 120 64" aria-hidden="true">
      <clipPath id={`moment-${Math.round(at * 100)}`}>
        <rect width="120" height="52" />
      </clipPath>
      <path className="moment__path" d="M20 52A40 40 0 0 1 100 52" />
      <circle clipPath={`url(#moment-${Math.round(at * 100)})`} className="moment__sun" cx={60 + 40 * Math.cos(angle)} cy={52 - 40 * Math.sin(angle)} r="12" />
      <path className="moment__horizon" d="M0 52H120" />
    </svg>
  );
}

/** Sun by day, crescent by night. */
export function DayMark({ day }: { day: boolean }) {
  return (
    <svg className={`daymark ${day ? "is-day" : "is-night"}`} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {day ? (
        <>
          <circle cx="12" cy="12" r="5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <path d="M20 14.5A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z" />
      )}
    </svg>
  );
}
