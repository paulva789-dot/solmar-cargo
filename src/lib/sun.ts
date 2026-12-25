/**
 * Where the sun is overhead, and how high it stands anywhere else, at a given moment.
 * Low-precision formulas from the Astronomical Almanac: good to about 0.01° in position,
 * far finer than a pixel on the map.
 */
const RAD = Math.PI / 180;
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export interface SunPoint {
  lat: number;
  lon: number;
}

/** The point on Earth directly under the sun. */
export function sunAt(ms: number): SunPoint {
  const d = ms / 86400000 - 10957.5; // days since 1 January 2000, 12:00 UTC
  const g = (357.529 + 0.98560028 * d) * RAD;
  const ecliptic = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic)) / RAD;
  const siderealTime = (18.697374558 + 24.06570982441908 * d) * 15;
  return { lat: Math.asin(Math.sin(tilt) * Math.sin(ecliptic)) / RAD, lon: wrap(rightAscension - siderealTime) };
}

/** Height of the sun above the horizon in degrees; negative at night. */
export function sunAltitude(lat: number, lon: number, sun: SunPoint): number {
  const sin =
    Math.sin(lat * RAD) * Math.sin(sun.lat * RAD) +
    Math.cos(lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((lon - sun.lon) * RAD);
  return Math.asin(Math.max(-1, Math.min(1, sin))) / RAD;
}

/** Sunrise and sunset are counted at -0.83°, when the sun's upper edge touches the horizon. */
export const isDaylight = (lat: number, lon: number, ms: number): boolean => sunAltitude(lat, lon, sunAt(ms)) > -0.83;

/** 0 in daylight to 1 in full night, soft through twilight. */
export function nightness(altitude: number): number {
  const x = Math.max(0, Math.min(1, (1 - altitude) / 13));
  return x * x * (3 - 2 * x);
}
