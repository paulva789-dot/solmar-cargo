/**
 * Route geometry for the live maps.
 *
 * - Air legs follow the great circle between the two airports.
 * - Ocean legs follow a hand-built network of real sea lanes (Panama, Suez,
 *   Malacca, Gibraltar, the Cape of Good Hope, the English Channel …) and are
 *   routed with Dijkstra, so ships go around continents instead of over them.
 * - Inland cities reach the sea by a road/rail leg to their gateway port.
 *
 * Pure functions, no map library: the map components only draw what this returns.
 */

export type LatLon = [number, number];
export type Mode = "air" | "ocean" | "road";
export type LegKind = "air" | "sea" | "road";

export interface Leg {
  kind: LegKind;
  path: LatLon[];
}

export interface Route {
  legs: Leg[];
  /** Every leg joined, longitudes unwrapped so the line never jumps across the map. */
  path: LatLon[];
  km: number;
}

/* ------------------------------------------------------------------ */
/* Sea-lane network                                                     */
/* ------------------------------------------------------------------ */

const NODES: Record<string, LatLon> = {
  // North America, Atlantic side
  nyA: [40.35, -73.6], usE: [35.5, -73.0], seF: [30.0, -79.6], mia: [25.75, -79.95], fkE: [24.85, -80.0], flS: [24.25, -81.6],
  gom: [26.5, -89.5], hou: [29.0, -94.6], yuc: [21.8, -85.6], ccS: [40.6, -69.0], halA: [44.3, -63.4],
  // Caribbean and Panama
  winP: [20.0, -73.8], wp2: [19.2, -75.0], jmE: [17.6, -76.0], hisN: [20.5, -70.0], kin: [17.6, -76.8], carC: [13.5, -76.5], ctg: [10.5, -75.8], panC: [9.55, -79.9],
  carE: [11.7, -61.1], atlW: [16.0, -50.0], panP: [8.3, -79.4], pz1: [7.0, -79.9], pz2: [6.8, -81.5],
  // South America
  brNE: [-5.0, -33.8], brR: [-8.5, -33.8], brE: [-14.0, -37.5], brS: [-19.5, -38.8], rio: [-24.0, -42.0], sanA: [-24.2, -46.2], rpl: [-35.8, -55.0], baA: [-35.0, -56.8],
  // Pacific
  pacCA: [12.0, -92.0], mexP: [20.0, -107.0], baja: [22.3, -110.3], bw1: [24.3, -113.0], bw2: [27.6, -116.0], bw3: [31.5, -117.6],
  laA: [33.6, -118.2], cw: [33.65, -118.9], cs: [33.3, -120.5],
  npE: [38.0, -135.0], npM: [43.0, -170.0], npW: [37.0, 150.0],
  // North Atlantic and northern Europe
  atlN: [42.0, -40.0], ech: [49.2, -6.0], bsS: [50.0, -2.0], dov: [50.95, 1.45], lhA: [49.6, -0.3],
  thA: [51.55, 1.7], nsS: [52.0, 2.9], rotA: [51.98, 3.95], antA: [51.45, 3.4], nsM: [54.0, 4.5],
  hamA: [54.0, 8.2], nsN: [57.3, 7.0], skag: [57.95, 10.6], gotA: [57.65, 11.65],
  // Iberia and the Mediterranean
  finis: [43.2, -10.0], lisA: [38.6, -9.6], csv: [36.7, -9.3], gibW: [35.95, -6.3], gibE: [36.0, -4.8],
  gat: [36.5, -2.0], capN: [37.4, -0.4], nao: [38.6, 0.7], valA: [39.4, -0.1], bcnA: [41.25, 2.3], lig: [43.0, 7.5], gnA: [44.2, 8.9],
  medW: [38.0, 4.5], sic: [37.4, 11.4], medC: [35.0, 18.0], medE: [33.8, 27.0],
  // Suez, Red Sea, Arabian Sea, Gulf
  psA: [31.6, 32.35], canM: [30.6, 32.33], sueS: [29.6, 32.55], gos: [28.4, 33.2], redN: [26.5, 35.0],
  redM: [20.0, 38.8], jedA: [21.45, 39.0], redS: [14.5, 42.0], bab: [12.6, 43.35], aden: [12.3, 45.5],
  gAdE: [13.0, 50.5], arab: [14.5, 58.0], omanA: [23.0, 60.6], gom2: [24.8, 57.6], hrm: [26.55, 56.55], dxbA: [25.25, 55.0],
  g1: [26.0, 55.6], gulfM: [26.2, 53.8], dmmA: [26.6, 50.4],
  // India and South-East Asia
  bomA: [18.85, 72.55], arbI: [7.5, 76.0], slS: [5.6, 80.6], malN: [6.1, 94.8], malNE: [5.8, 97.8],
  malM: [2.95, 100.75], malS: [1.85, 102.4], sinA: [1.15, 103.75], sinE: [1.35, 104.6],
  // East Asia
  scsS: [5.0, 108.5], scsN: [15.0, 113.0], hkA: [22.0, 114.3], twS: [24.0, 119.0], ecs: [28.0, 122.5],
  shaA: [31.0, 123.0], kyu: [30.5, 129.5], jpS: [32.4, 134.5], izu: [34.2, 139.6], tyoA: [35.2, 139.75],
  mky: [25.6, 126.4], phs: [20.0, 140.0],
  // Oceania
  pac5: [5.0, 152.0], pacE5: [-5.0, 166.0], cor: [-20.0, 160.0], cor30: [-31.5, 155.0], syE: [-33.5, 152.3], sydA: [-33.9, 151.35],
  kar: [-2.0, 108.6], jav: [-5.0, 111.0], j2: [-6.2, 114.5], lomN: [-8.1, 115.85], lomS: [-9.2, 115.8], ausW: [-22.0, 112.0],
  leeu: [-35.3, 115.0], bight: [-36.5, 128.0], bassW: [-39.2, 143.0], bassE: [-39.3, 148.2], syC: [-37.0, 150.5],
  tas: [-34.5, 162.0], ncp: [-33.6, 173.5], akE: [-35.6, 175.2], akN: [-30.0, -172.0], sp2: [5.0, -150.0], aklA: [-36.75, 174.95],
  // Africa
  canW: [28.5, -19.5], dakA: [14.6, -17.6], sle: [7.5, -15.0], lib: [4.0, -8.0], gh: [4.3, -2.0], temA: [5.5, 0.0], lagA: [6.3, 3.4],
  cpW: [-35.0, 17.5], cape: [-35.3, 20.0], pe: [-34.5, 26.5], tk: [-31.5, 31.0], moz1: [-25.0, 36.0], moz2: [-16.0, 41.5],
  mbaA: [-4.1, 40.2], som2: [2.0, 47.5], somE: [8.0, 55.0],
};

const EDGES = `
nyA-usE usE-seF seF-mia mia-fkE fkE-flS flS-gom gom-hou flS-yuc yuc-panC yuc-gom usE-winP winP-wp2 wp2-jmE jmE-kin kin-carC
carC-panC carC-ctg ctg-panC winP-hisN hisN-atlW carE-carC carE-atlW carE-brNE nyA-ccS ccS-halA halA-atlN nyA-atlN
usE-atlN usE-atlW atlW-atlN panC-panP panP-pz1 pz1-pz2
brNE-brR brR-brE brE-brS brS-rio rio-sanA rio-rpl rpl-baA brNE-dakA rio-cape
pz2-pacCA pacCA-mexP mexP-baja baja-bw1 bw1-bw2 bw2-bw3 bw3-laA laA-cw cw-cs cs-npE npE-npM npM-npW npW-izu
atlN-ech ech-bsS bsS-dov bsS-lhA dov-thA dov-nsS thA-nsS nsS-rotA nsS-antA dov-antA nsS-nsM nsM-hamA nsM-nsN
nsN-skag skag-gotA ech-finis finis-atlN finis-lisA lisA-csv csv-gibW gibW-gibE csv-canW
gibE-gat gat-capN capN-nao nao-valA nao-medW valA-bcnA bcnA-lig lig-gnA lig-medW gibE-medW
medW-sic sic-medC medC-medE medE-psA psA-canM canM-sueS sueS-gos gos-redN redN-redM redM-jedA redN-jedA
redM-redS redS-bab bab-aden aden-gAdE gAdE-arab arab-omanA omanA-gom2 gom2-hrm hrm-dxbA hrm-g1 g1-gulfM gulfM-dmmA gulfM-dxbA
arab-bomA bomA-omanA bomA-arbI arab-arbI arbI-slS slS-malN malN-malNE malNE-malM malM-malS malS-sinA sinA-sinE
sinE-scsS scsS-scsN scsN-hkA hkA-twS twS-ecs ecs-shaA shaA-kyu kyu-jpS jpS-izu izu-tyoA shaA-mky mky-phs izu-phs
phs-pac5 pac5-pacE5 pacE5-cor cor-cor30 cor30-syE syE-sydA
sinE-kar kar-jav jav-j2 j2-lomN lomN-lomS lomS-ausW ausW-leeu leeu-bight bight-bassW bassW-bassE bassE-syC syC-sydA
sydA-tas tas-ncp ncp-akE akE-aklA akE-akN akN-sp2 sp2-npE
canW-dakA dakA-sle sle-lib lib-gh gh-temA temA-lagA lib-cpW cpW-cape cape-pe pe-tk tk-moz1 moz1-moz2 moz2-mbaA mbaA-som2
som2-somE somE-arab
`
  .trim()
  .split(/\s+/)
  .map((e) => e.split("-") as [string, string]);

/** Container ports: where the quay is, and which sea-lane node ships leave it by. */
export const PORTS = {
  nyc: { name: "Port of New York and New Jersey", at: [40.67, -74.05], node: "nyA" },
  mia: { name: "PortMiami", at: [25.77, -80.17], node: "mia" },
  hou: { name: "Port Houston", at: [29.73, -95.27], node: "hou" },
  lgb: { name: "Port of Long Beach", at: [33.75, -118.22], node: "laA" },
  hal: { name: "Port of Halifax", at: [44.64, -63.57], node: "halA" },
  ctg: { name: "Port of Cartagena", at: [10.4, -75.53], node: "ctg" },
  kin: { name: "Port of Kingston", at: [17.97, -76.8], node: "kin" },
  col: { name: "Colón", at: [9.36, -79.9], node: "panC" },
  san: { name: "Port of Santos", at: [-23.96, -46.3], node: "sanA" },
  bue: { name: "Port of Buenos Aires", at: [-34.6, -58.37], node: "baA" },
  lgw: { name: "London Gateway", at: [51.5, 0.45], node: "thA" },
  rtm: { name: "Port of Rotterdam", at: [51.95, 4.05], node: "rotA" },
  ant: { name: "Port of Antwerp-Bruges", at: [51.27, 4.35], node: "antA" },
  ham: { name: "Port of Hamburg", at: [53.54, 9.97], node: "hamA" },
  lhv: { name: "Port of Le Havre", at: [49.48, 0.11], node: "lhA" },
  got: { name: "Port of Gothenburg", at: [57.69, 11.9], node: "gotA" },
  lis: { name: "Port of Lisbon", at: [38.7, -9.15], node: "lisA" },
  bcn: { name: "Port of Barcelona", at: [41.35, 2.17], node: "bcnA" },
  val: { name: "Port of Valencia", at: [39.44, -0.32], node: "valA" },
  gen: { name: "Port of Genoa", at: [44.41, 8.92], node: "gnA" },
  jed: { name: "Jeddah Islamic Port", at: [21.48, 39.17], node: "jedA" },
  dxb: { name: "Jebel Ali", at: [25.01, 55.06], node: "dxbA" },
  dmm: { name: "King Abdulaziz Port, Dammam", at: [26.5, 50.2], node: "dmmA" },
  bom: { name: "Nhava Sheva", at: [18.95, 72.95], node: "bomA" },
  sin: { name: "Port of Singapore", at: [1.26, 103.84], node: "sinA" },
  hkg: { name: "Port of Hong Kong", at: [22.3, 114.17], node: "hkA" },
  sha: { name: "Port of Shanghai (Yangshan)", at: [30.63, 122.07], node: "shaA" },
  tyo: { name: "Port of Tokyo", at: [35.62, 139.8], node: "tyoA" },
  syd: { name: "Port Botany", at: [-33.97, 151.22], node: "sydA" },
  akl: { name: "Ports of Auckland", at: [-36.84, 174.79], node: "aklA" },
  tem: { name: "Port of Tema", at: [5.63, 0.02], node: "temA" },
  lag: { name: "Apapa, Lagos", at: [6.43, 3.39], node: "lagA" },
  mba: { name: "Port of Mombasa", at: [-4.05, 39.67], node: "mbaA" },
  dkr: { name: "Port of Dakar", at: [14.68, -17.43], node: "dakA" },
} satisfies Record<string, { name: string; at: LatLon; node: string }>;

export type PortId = keyof typeof PORTS;

/* ------------------------------------------------------------------ */
/* Spherical helpers                                                    */
/* ------------------------------------------------------------------ */

const R = 6371;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Points along the great circle from a to b (inclusive), one every ~stepKm. */
export function greatCircle(a: LatLon, b: LatLon, stepKm = 150): LatLon[] {
  const d = haversineKm(a, b) / R;
  if (d < 1e-6) return [a, b];
  const n = Math.max(1, Math.ceil((d * R) / stepKm));
  const [φ1, λ1, φ2, λ2] = [rad(a[0]), rad(a[1]), rad(b[0]), rad(b[1])];
  const out: LatLon[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);
    out.push([deg(Math.atan2(z, Math.hypot(x, y))), deg(Math.atan2(y, x))]);
  }
  return out;
}

/** Shift longitudes so consecutive points never differ by more than 180°. */
export function unwrap(path: LatLon[]): LatLon[] {
  const out: LatLon[] = [];
  let prev: number | null = null;
  for (const [lat, lon0] of path) {
    let lon = lon0;
    if (prev !== null) {
      while (lon - prev > 180) lon -= 360;
      while (lon - prev < -180) lon += 360;
    }
    out.push([lat, lon]);
    prev = lon;
  }
  return out;
}

export function pathKm(path: LatLon[]): number {
  let km = 0;
  for (let i = 1; i < path.length; i++) km += haversineKm(path[i - 1], path[i]);
  return km;
}

/* ------------------------------------------------------------------ */
/* Sea routing                                                          */
/* ------------------------------------------------------------------ */

let ADJ: Record<string, { to: string; km: number }[]> | null = null;
function adjacency() {
  if (ADJ) return ADJ;
  const adj: Record<string, { to: string; km: number }[]> = {};
  for (const id of Object.keys(NODES)) adj[id] = [];
  for (const [a, b] of EDGES) {
    if (!NODES[a] || !NODES[b]) throw new Error(`Unknown sea-lane node in edge ${a}-${b}`);
    const km = haversineKm(NODES[a], NODES[b]);
    adj[a].push({ to: b, km });
    adj[b].push({ to: a, km });
  }
  ADJ = adj;
  return adj;
}

/** Shortest chain of sea-lane nodes between two nodes (Dijkstra). */
export function seaNodes(from: string, to: string): string[] {
  const adj = adjacency();
  const dist: Record<string, number> = { [from]: 0 };
  const prev: Record<string, string> = {};
  const open = new Set([from]);
  const done = new Set<string>();
  while (open.size) {
    let u = "";
    let best = Infinity;
    for (const n of open) if (dist[n] < best) [u, best] = [n, dist[n]];
    open.delete(u);
    if (u === to) break;
    done.add(u);
    for (const { to: v, km } of adj[u]) {
      if (done.has(v)) continue;
      const nd = best + km;
      if (nd < (dist[v] ?? Infinity)) {
        dist[v] = nd;
        prev[v] = u;
        open.add(v);
      }
    }
  }
  if (from !== to && !prev[to]) return [from, to];
  const chain = [to];
  while (chain[0] !== from) chain.unshift(prev[chain[0]]);
  return chain;
}

/** Quay-to-quay sea path between two ports. */
export function seaPath(a: PortId, b: PortId): LatLon[] {
  const pa = PORTS[a];
  const pb = PORTS[b];
  const pts: LatLon[] = [pa.at, ...seaNodes(pa.node, pb.node).map((n) => NODES[n]), pb.at];
  const dense: LatLon[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) dense.push(...greatCircle(pts[i - 1], pts[i], 250).slice(1));
  return dense;
}

/* ------------------------------------------------------------------ */
/* Door-to-door routes                                                  */
/* ------------------------------------------------------------------ */

export interface Endpoint {
  lat: number;
  lon: number;
  /**
   * Gateway port(s) for ocean freight: the city's own port, or the ports an inland city
   * trucks or rails to. With several, the shortest door-to-door combination is used.
   */
  port?: PortId | readonly PortId[];
}

const portList = (p?: PortId | readonly PortId[]): PortId[] => (p === undefined ? [] : typeof p === "string" ? [p] : [...p]);

/** The gateway pair with the shortest road + sea + road distance. */
export function bestPorts(from: Endpoint, to: Endpoint): [PortId, PortId] | null {
  let best: [PortId, PortId] | null = null;
  let bestKm = Infinity;
  for (const pa of portList(from.port))
    for (const pb of portList(to.port)) {
      if (pa === pb) continue;
      const km = haversineKm([from.lat, from.lon], PORTS[pa].at) + pathKm(seaPath(pa, pb)) + haversineKm(PORTS[pb].at, [to.lat, to.lon]);
      if (km < bestKm) [best, bestKm] = [[pa, pb], km];
    }
  return best;
}

export function routeFor(mode: Mode, from: Endpoint, to: Endpoint): Route {
  const a: LatLon = [from.lat, from.lon];
  const b: LatLon = [to.lat, to.lon];
  const legs: Leg[] = [];
  const ports = mode === "ocean" ? bestPorts(from, to) : null;
  if (ports) {
    const pa = PORTS[ports[0]].at;
    const pb = PORTS[ports[1]].at;
    if (haversineKm(a, pa) > 25) legs.push({ kind: "road", path: greatCircle(a, pa, 40) });
    legs.push({ kind: "sea", path: seaPath(ports[0], ports[1]) });
    if (haversineKm(pb, b) > 25) legs.push({ kind: "road", path: greatCircle(pb, b, 40) });
  } else {
    legs.push({ kind: mode === "road" ? "road" : "air", path: greatCircle(a, b, mode === "road" ? 40 : 150) });
  }

  // Unwrap across legs so every leg shares one continuous longitude frame.
  const flat = unwrap(legs.flatMap((l) => l.path));
  let i = 0;
  const framed = legs.map((l) => {
    const path = flat.slice(i, i + l.path.length);
    i += l.path.length;
    return { ...l, path };
  });
  return { legs: framed, path: flat, km: Math.round(pathKm(flat)) };
}

/** Position and compass heading at fraction f (0–1) of a path, measured by distance. */
export function pointAlong(path: LatLon[], f: number): { at: LatLon; heading: number } {
  if (path.length < 2) return { at: path[0] ?? [0, 0], heading: 0 };
  const t = Math.min(1, Math.max(0, f)) * pathKm(path);
  let run = 0;
  for (let i = 1; i < path.length; i++) {
    const seg = haversineKm(path[i - 1], path[i]);
    if (run + seg >= t || i === path.length - 1) {
      const k = seg ? Math.min(1, (t - run) / seg) : 0;
      const [a, b] = [path[i - 1], path[i]];
      const at: LatLon = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      const heading = (deg(Math.atan2((b[1] - a[1]) * Math.cos((((a[0] + b[0]) / 2) * Math.PI) / 180), b[0] - a[0])) + 360) % 360;
      return { at, heading };
    }
    run += seg;
  }
  return { at: path[path.length - 1], heading: 0 };
}

/** Split a path at fraction f into the part already travelled and the part still ahead. */
export function splitAt(path: LatLon[], f: number): [LatLon[], LatLon[]] {
  if (f <= 0) return [[path[0]], path];
  if (f >= 1) return [path, [path[path.length - 1]]];
  const t = f * pathKm(path);
  let run = 0;
  for (let i = 1; i < path.length; i++) {
    const seg = haversineKm(path[i - 1], path[i]);
    if (run + seg >= t) {
      const { at } = pointAlong([path[i - 1], path[i]], seg ? (t - run) / seg : 0);
      return [[...path.slice(0, i), at], [at, ...path.slice(i)]];
    }
    run += seg;
  }
  return [path, [path[path.length - 1]]];
}

/** Share of a departure→arrival window that has elapsed at `now`, clamped to 0–1. */
export const elapsed = (departAt: number, arriveAt: number, now = Date.now()): number =>
  arriveAt <= departAt ? (now >= arriveAt ? 1 : 0) : Math.min(1, Math.max(0, (now - departAt) / (arriveAt - departAt)));

/** Exposed for tests that check no sea lane crosses land. */
export { NODES as SEA_NODES, EDGES as SEA_EDGES };
