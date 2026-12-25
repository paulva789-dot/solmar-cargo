/**
 * The SolMar sea: our own coastlines (Natural Earth) drawn with Leaflet, with the real day and
 * night over them and the sun where it is overhead right now.
 *
 * Nothing here comes from a tile server, so the map appears at once and needs no key. Loaded
 * lazily (see MapView) so Leaflet stays out of the main bundle. Vehicles move along their routes
 * in real time between `departAt` and `arriveAt` without re-rendering React.
 */
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FeatureCollection, MultiPolygon, Position } from "geojson";
import { useEffect, useRef, type ReactNode } from "react";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";
import { elapsed, pointAlong, splitAt, type LatLon, type Route } from "../lib/geo";
import { nightness, sunAltitude, sunAt } from "../lib/sun";

export type Vehicle = "plane" | "ship";

export interface MapPlace {
  id: string;
  lat: number;
  lon: number;
  label: string;
  kind?: "origin" | "destination" | "hub";
  /** Show the label permanently instead of on hover. */
  pinned?: boolean;
  below?: boolean;
}

export interface MapLane {
  id: string;
  route: Route;
  /** With a vehicle and a live window, it moves from departAt to arriveAt (epoch ms). */
  vehicle?: Vehicle;
  departAt?: number;
  arriveAt?: number;
  label?: string;
  hot?: boolean;
}

/** What to show: points to frame, or null for the whole world. `key` changes when the view should move. */
export interface Frame {
  key: string;
  points: LatLon[];
}

export interface LiveMapProps {
  label: string;
  lanes: MapLane[];
  places: MapPlace[];
  frame: Frame | null;
  sunLabel: string;
  /** Called with a lane id when its vehicle is chosen. */
  onPick?: (id: string) => void;
  children?: ReactNode;
}

const ICONS: Record<Vehicle, string> = {
  plane:
    '<path d="M12 2c.9 0 1.5 1 1.5 2.4V9l8 4.8v2l-8-2.3v4.7l2.3 1.7v1.6L12 20.500l-3.8 1v-1.6l2.300-1.700v-4.700l-8 2.300v-2l8-4.800V4.400C10.500 3 11.100 2 12 2z" fill="currentColor" stroke="none"/>',
  ship: '<path d="M4 13l8-3 8 3-2 6H6z" fill="currentColor" stroke="none"/><path d="M8 10.500V7h8v3.500M12 7V3.500"/><path d="M2.500 21.500c1.600 0 1.600-1 3.200-1s1.600 1 3.200 1 1.600-1 3.100-1 1.600 1 3.200 1 1.600-1 3.200-1 1.600 1 3.100 1"/>',
};

const COPIES = [0, -360, 360];
const NIGHT_PX = 256;
/**
 * The opening view. Wide screens show the whole world, centred so lanes from Miami reach both Europe
 * and, across the Pacific, Shanghai. Tall phone screens would then show mostly ice, so they come closer.
 */
function world(size: L.Point): { centre: L.LatLngTuple; min: number; zoom: number } {
  const step = (px: number) => Math.ceil(Math.log2(Math.max(px, 256) / 256) * 4) / 4;
  const min = step(size.x);
  return { centre: size.x < 700 ? [22, -36] : [16, -52], min, zoom: Math.max(min, step(size.y * 1.4)) };
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shift = (path: LatLon[], k: number) => (k ? path.map(([a, b]) => [a, b + k] as LatLon) : path) as L.LatLngExpression[];

function vehicleIcon(v: Vehicle, hot: boolean, heading: number) {
  const turn = v === "plane" ? ` style="transform:rotate(${Math.round(heading)}deg)"` : "";
  const html = `<span class="lm-vehicle${hot ? " is-hot" : ""}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${turn}>${ICONS[v]}</svg></span>`;
  return L.divIcon({ html, className: "lm-vehicle-wrap", iconSize: [44, 44], iconAnchor: [22, 22] });
}

function continuous(ring: Position[]): Position[] {
  let turn = 0;
  return ring.map(([lon, lat], i) => {
    const step = i ? lon - ring[i - 1][0] : 0;
    if (step > 180) turn -= 360;
    if (step < -180) turn += 360;
    return [lon + turn, lat];
  });
}

function landLayers(topology: unknown, renderer: L.Renderer) {
  const topo = topology as Topology;
  const shape = feature(topo, topo.objects.land) as FeatureCollection<MultiPolygon>;
  // Outlines that cross the date line jump from 180 to -180, which would draw a line across the map.
  for (const f of shape.features) f.geometry.coordinates = f.geometry.coordinates.map((polygon) => polygon.map(continuous));
  return COPIES.map((k) =>
    L.geoJSON(shape, {
      pane: "land",
      interactive: false,
      coordsToLatLng: ([lon, lat]) => L.latLng(lat, lon + k),
      style: { renderer, className: "lm-land" } as L.PathOptions,
    })
  );
}

/** Night drawn as an image in the map's own projection, one pixel per 1.4 degrees, then smoothed by the browser. */
function nightImage(canvas: HTMLCanvasElement, now: number): string {
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const sun = sunAt(now);
  const img = ctx.createImageData(NIGHT_PX, NIGHT_PX);
  for (let y = 0; y < NIGHT_PX; y++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / NIGHT_PX))) * 180) / Math.PI;
    for (let x = 0; x < NIGHT_PX; x++) {
      const i = (y * NIGHT_PX + x) * 4;
      img.data[i] = 3;
      img.data[i + 1] = 24;
      img.data[i + 2] = 38;
      img.data[i + 3] = nightness(sunAltitude(lat, ((x + 0.5) / NIGHT_PX) * 360 - 180, sun)) * 170;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export default function LiveMap({ label, lanes, places, frame, sunLabel, onPick, children }: LiveMapProps) {
  const el = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const showing = useRef<Frame | null>(null);

  // Create the map, its coastlines and the daylight once.
  useEffect(() => {
    const box = el.current;
    if (!box) return;
    const m = L.map(box, {
      zoomControl: false,
      scrollWheelZoom: false,
      worldCopyJump: true,
      zoomSnap: 0.25,
      maxZoom: 6,
      dragging: !L.Browser.mobile,
      maxBounds: [
        [-80, -Infinity],
        [84, Infinity],
      ],
      maxBoundsViscosity: 1,
    }).setView([16, -52], 2);
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    m.attributionControl.addAttribution('Coastlines: <a href="https://www.naturalearthdata.com/">Natural Earth</a>');
    L.control.zoom({ position: "topright" }).addTo(m);

    // Wheel-zoom only after the visitor engages with the map, so the page still scrolls past it.
    m.on("click focus", () => m.scrollWheelZoom.enable());
    m.on("mouseout blur", () => m.scrollWheelZoom.disable());

    // Land.
    m.createPane("land").style.zIndex = "210";
    const renderer = L.svg({ pane: "land", padding: 0.4 });
    let land = landLayers(land110, renderer);
    land.forEach((l) => l.addTo(m));

    // Closer in, swap to finer coastlines. If that download fails, the simple ones stay.
    let gone = false;
    const refine = () => {
      if (m.getZoom() < 3) return;
      m.off("zoomend", refine);
      import("world-atlas/land-50m.json")
        .then((fine) => {
          if (gone) return;
          const next = landLayers(fine.default, renderer);
          next.forEach((l) => l.addTo(m));
          land.forEach((l) => l.remove());
          land = next;
        })
        .catch(() => undefined);
    };
    m.on("zoomend", refine);

    // Day, night and the sun, refreshed every minute.
    m.createPane("night").style.zIndex = "220";
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = NIGHT_PX;
    const edge = 85.0511287798;
    const nights = COPIES.map((k) =>
      L.imageOverlay(nightImage(canvas, Date.now()), [[-edge, -180 + k], [edge, 180 + k]], { pane: "night", interactive: false }).addTo(m)
    );
    const suns = COPIES.map((k) =>
      L.marker([0, k], {
        icon: L.divIcon({ html: '<span class="lm-sun"></span>', className: "lm-sun-wrap", iconSize: [44, 44], iconAnchor: [22, 22] }),
        keyboard: false,
        zIndexOffset: -1000,
      })
        .bindTooltip(sunLabel, { direction: "top", offset: [0, -16], className: "lm-tip" })
        .addTo(m)
    );
    const shine = () => {
      const now = Date.now();
      const url = nightImage(canvas, now);
      nights.forEach((n) => n.setUrl(url));
      const sun = sunAt(now);
      suns.forEach((s, i) => s.setLatLng([sun.lat, sun.lon + COPIES[i]]));
    };
    shine();
    const clock = window.setInterval(shine, 60000);

    layer.current = L.layerGroup().addTo(m);
    map.current = m;

    // The world always fills the frame, so nothing appears twice.
    let last = 0;
    const fill = () => {
      m.invalidateSize();
      const size = m.getSize();
      if (size.x === last) return; // touching the limits would interrupt a move in progress
      last = size.x;
      const { centre, min, zoom } = world(size);
      m.setMinZoom(0); // lift the old limit first: raising it above the current zoom starts an animation
      if (!showing.current) m.setView(centre, zoom, { animate: false });
      m.setMinZoom(min);
    };
    const ro = new ResizeObserver(fill);
    ro.observe(box);
    fill();

    return () => {
      gone = true;
      window.clearInterval(clock);
      ro.disconnect();
      // Leaflet's zoom timer outlives remove() and would then throw.
      (m as unknown as { _animatingZoom: boolean })._animatingZoom = false;
      m.remove();
      map.current = null;
      showing.current = null;
    };
    // The sun's label is refreshed by remounting when the language changes (see MapView).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw lanes, places and vehicles; keep vehicles moving.
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const now = Date.now();
    const moving: { path: LatLon[]; from: number; to: number; done: L.Polyline[]; cars: L.Marker[] }[] = [];

    for (const lane of lanes) {
      const cls = lane.hot ? " is-hot" : "";
      for (const k of COPIES) {
        for (const leg of lane.route.legs) {
          L.polyline(shift(leg.path, k), { className: `lm-leg lm-leg--${leg.kind}${cls}`, interactive: false }).addTo(g);
        }
      }
      if (!lane.vehicle || lane.departAt === undefined || lane.arriveAt === undefined) continue;
      const vehicle = lane.vehicle;
      const path = lane.route.path;
      const f = elapsed(lane.departAt, lane.arriveAt, now);
      const { at, heading } = pointAlong(path, f);
      const done: L.Polyline[] = [];
      const cars = COPIES.map((k) => {
        done.push(L.polyline(shift(splitAt(path, f)[0], k), { className: `lm-done${cls}`, interactive: false }).addTo(g));
        const car = L.marker([at[0], at[1] + k], {
          icon: vehicleIcon(vehicle, !!lane.hot, heading),
          keyboard: k === 0,
          title: lane.label,
          alt: lane.label,
          zIndexOffset: 1000,
        }).addTo(g);
        if (lane.label) car.bindTooltip(lane.label, { direction: "top", offset: [0, -16], className: "lm-tip" });
        car.on("click", () => pick.current?.(lane.id));
        car.on("keydown", (e) => {
          if ((e as unknown as L.LeafletKeyboardEvent).originalEvent.key === "Enter") pick.current?.(lane.id);
        });
        return car;
      });
      moving.push({ path, from: lane.departAt, to: lane.arriveAt, done, cars });
    }

    for (const p of places) {
      for (const k of COPIES) {
        L.circleMarker([p.lat, p.lon + k], { radius: p.kind === "hub" ? 4 : 6, className: `lm-place lm-place--${p.kind ?? "hub"}` })
          .addTo(g)
          .bindTooltip(p.label, {
            permanent: !!p.pinned,
            direction: p.below ? "bottom" : "top",
            offset: [0, p.below ? 8 : -6],
            className: `lm-tip${p.pinned ? " lm-tip--pinned" : ""}`,
          });
      }
    }

    const tick = () => {
      const t = Date.now();
      for (const v of moving) {
        const f = elapsed(v.from, v.to, t);
        const travelled = splitAt(v.path, f)[0];
        const [lat, lon] = pointAlong(v.path, f).at;
        v.done.forEach((line, i) => line.setLatLngs(shift(travelled, COPIES[i])));
        v.cars.forEach((car, i) => car.setLatLng([lat, lon + COPIES[i]]));
      }
    };
    const id = window.setInterval(tick, 3000);
    return () => window.clearInterval(id);
  }, [lanes, places]);

  // Move the view when the visitor picks a shipment or a region.
  useEffect(() => {
    const m = map.current;
    if (!m || showing.current?.key === frame?.key) return;
    showing.current = frame;
    const animate = !reduceMotion();
    if (!frame) {
      const { centre, zoom } = world(m.getSize());
      m.flyTo(centre, zoom, { animate, duration: 1.2 });
      return;
    }
    const wide = m.getSize().x > 900;
    m.flyToBounds(L.latLngBounds(frame.points as L.LatLngExpression[]), {
      paddingTopLeft: wide ? [400, 70] : [40, 150],
      paddingBottomRight: wide ? [90, 60] : [40, 50],
      maxZoom: 5,
      animate,
      duration: 1.2,
    });
  }, [frame]);

  return (
    <div className="lm" role="region" aria-label={label}>
      <div ref={el} className="lm__canvas" />
      {children && <div className="lm__overlay">{children}</div>}
    </div>
  );
}
