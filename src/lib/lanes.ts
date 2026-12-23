/**
 * SolMar's network: a Miami hub with partner gateways in every region it serves.
 * Language-independent (city names are proper nouns); routes come from lib/geo.
 */
import { PORTS, haversineKm, routeFor, type LatLon, type PortId, type Route } from "./geo";

export type RegionId = "na" | "latam" | "eu" | "af" | "me" | "apac";
export type LaneMode = "ocean" | "air";

export interface Gateway {
  id: PortId;
  city: string;
  country: string;
  region: RegionId;
}

export const HUB: Gateway = { id: "mia", city: "Miami", country: "USA", region: "na" };

export const GATEWAYS: Gateway[] = [
  HUB,
  { id: "hou", city: "Houston", country: "USA", region: "na" },
  { id: "lgb", city: "Long Beach", country: "USA", region: "na" },
  { id: "kin", city: "Kingston", country: "Jamaica", region: "latam" },
  { id: "ctg", city: "Cartagena", country: "Colombia", region: "latam" },
  { id: "san", city: "Santos", country: "Brazil", region: "latam" },
  { id: "rtm", city: "Rotterdam", country: "Netherlands", region: "eu" },
  { id: "val", city: "Valencia", country: "Spain", region: "eu" },
  { id: "lag", city: "Lagos", country: "Nigeria", region: "af" },
  { id: "tem", city: "Tema", country: "Ghana", region: "af" },
  { id: "dxb", city: "Jebel Ali", country: "UAE", region: "me" },
  { id: "sin", city: "Singapore", country: "Singapore", region: "apac" },
  { id: "sha", city: "Shanghai", country: "China", region: "apac" },
];

/** The gateway that represents each region in the estimator. */
export const REGION_GATEWAY: Record<RegionId, PortId> = { na: "mia", latam: "ctg", eu: "rtm", af: "lag", me: "dxb", apac: "sha" };

const at = (id: PortId): LatLon => PORTS[id].at;
const endpoint = (id: PortId) => ({ lat: at(id)[0], lon: at(id)[1], port: id });

export function laneRoute(mode: LaneMode, from: PortId, to: PortId): Route {
  return routeFor(mode, endpoint(from), endpoint(to));
}

/** Distance between two regions' gateways: sailing distance by sea, great circle otherwise. */
export function regionKm(mode: "air" | "ocean" | "road", from: RegionId, to: RegionId): number {
  if (from === to) return mode === "ocean" ? 1500 : 1100;
  const a = REGION_GATEWAY[from];
  const b = REGION_GATEWAY[to];
  if (mode === "ocean") return laneRoute("ocean", a, b).km;
  const km = haversineKm(at(a), at(b));
  return mode === "road" ? km * 1.25 : km;
}

/* ------------------------------------------------------------------ */
/* Demo shipments                                                       */
/* ------------------------------------------------------------------ */

const DAY = 86400000;

export interface DemoShipment {
  ref: string;
  /** How many of the four stages are complete (1–4). */
  stage: number;
  mode: LaneMode;
  origin: Gateway;
  destination: Gateway;
  route: Route;
  /** Stage timestamps: received, customs cleared, departed (in transit), out for delivery. */
  times: [number, number, number, number];
  departAt: number;
  arriveAt: number;
  etaMs: number;
  percent: number;
}

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic DEMO shipment for a reference. Every lane runs through the Miami hub.
 * Replace with a call to your tracking API before going live.
 */
export function demoShipment(ref: string, now = Date.now()): DemoShipment {
  // Stage keeps its original rule (sum of character codes) so the documented demo numbers still match.
  const seed = [...ref].reduce((a, c) => a + c.charCodeAt(0), 0);
  const stage = (seed % 4) + 1;
  const h = hash(ref);
  const partners = GATEWAYS.filter((g) => g.id !== HUB.id && g.region !== "na");
  const partner = partners[h % partners.length];
  const outbound = ((h >>> 5) & 1) === 0;
  const origin = outbound ? HUB : partner;
  const destination = outbound ? partner : HUB;
  const mode: LaneMode = (h >>> 9) % 4 === 0 ? "air" : "ocean";
  const route = laneRoute(mode, origin.id, destination.id);

  const transit = mode === "ocean" ? route.km / 600 : 0.5 + route.km / 19200;
  // received → customs → departure → arrival+clearance (out for delivery) → delivered
  const gaps = [1, mode === "ocean" ? 2 : 0.5, transit + (mode === "ocean" ? 2 : 1), 0.6];
  const offsets = gaps.reduce<number[]>((acc, g) => [...acc, acc[acc.length - 1] + g * DAY], [0]);
  const frac = 0.15 + 0.7 * (((h >>> 13) % 100) / 100);
  const start = now - (offsets[stage - 1] + frac * (offsets[stage] - offsets[stage - 1]));
  const times = offsets.slice(0, 4).map((o) => Math.round(start + o)) as DemoShipment["times"];
  const departAt = times[2];

  return {
    ref,
    stage,
    mode,
    origin,
    destination,
    route,
    times,
    departAt,
    arriveAt: Math.round(departAt + transit * DAY),
    etaMs: Math.round(start + offsets[4]),
    percent: Math.round((stage / 4) * 100),
  };
}

/** Sea or air lanes from the Miami hub to every partner gateway, for the reach map. */
export function networkLanes(): { id: string; region: RegionId; route: Route }[] {
  return GATEWAYS.filter((g) => g.id !== HUB.id).map((g) => ({
    id: `mia-${g.id}`,
    region: g.region,
    route: laneRoute("ocean", HUB.id, g.id),
  }));
}
