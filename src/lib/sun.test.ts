import { describe, expect, it } from "vitest";
import { isDaylight, nightness, sunAltitude, sunAt } from "./sun";

describe("sun position", () => {
  it("stands over the tropics at the solstices and the equator at the equinox", () => {
    expect(sunAt(Date.UTC(2026, 5, 21, 8)).lat).toBeCloseTo(23.44, 1);
    expect(sunAt(Date.UTC(2026, 11, 21, 20)).lat).toBeCloseTo(-23.44, 1);
    // March equinox 2026: 20 March, 14:46 UTC.
    expect(Math.abs(sunAt(Date.UTC(2026, 2, 20, 14, 46)).lat)).toBeLessThan(0.05);
  });

  it("is near Greenwich at noon UTC, off by the equation of time", () => {
    // 11 February: the sun runs about 14 minutes late, so it is still 3.5 degrees east.
    expect(sunAt(Date.UTC(2026, 1, 11, 12)).lon).toBeCloseTo(3.55, 0);
    // 3 November: about 16 minutes early, so already 4 degrees west.
    expect(sunAt(Date.UTC(2026, 10, 3, 12)).lon).toBeCloseTo(-4.1, 0);
  });

  it("moves west by 15 degrees an hour", () => {
    const a = sunAt(Date.UTC(2026, 6, 1, 12)).lon;
    const b = sunAt(Date.UTC(2026, 6, 1, 13)).lon;
    expect(a - b).toBeCloseTo(15, 1);
  });
});

describe("day and night", () => {
  it("is overhead at the subsolar point and underfoot on the other side", () => {
    const sun = sunAt(Date.UTC(2026, 3, 10, 9));
    expect(sunAltitude(sun.lat, sun.lon, sun)).toBeCloseTo(90, 3);
    expect(sunAltitude(-sun.lat, sun.lon + 180, sun)).toBeCloseTo(-90, 3);
  });

  it("matches known sunrise and sunset times in Miami", () => {
    // Miami, 21 June 2026: sunrise 06:30, sunset 20:15 local time (UTC-4).
    const at = (h: number, m: number) => isDaylight(25.77, -80.17, Date.UTC(2026, 5, 21, h + 4, m));
    expect(at(6, 20)).toBe(false);
    expect(at(6, 40)).toBe(true);
    expect(at(20, 5)).toBe(true);
    expect(at(20, 25)).toBe(false);
  });

  it("gives polar day and polar night", () => {
    for (let h = 0; h < 24; h++) {
      expect(isDaylight(80, 20, Date.UTC(2026, 5, 21, h))).toBe(true);
      expect(isDaylight(80, 20, Date.UTC(2026, 11, 21, h))).toBe(false);
    }
  });

  it("fades through twilight", () => {
    expect(nightness(20)).toBe(0);
    expect(nightness(-30)).toBe(1);
    expect(nightness(-5)).toBeGreaterThan(0.2);
    expect(nightness(-5)).toBeLessThan(0.8);
  });
});
