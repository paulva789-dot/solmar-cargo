/**
 * Interactive map: OpenStreetMap data (CARTO basemaps) drawn with Leaflet.
 *
 * Loaded lazily (see RouteMap) so Leaflet stays out of the main bundle.
 * Routes come from lib/geo; vehicles move along them in real time between
 * `departAt` and `arriveAt`, re-positioned every few seconds without re-rendering React.
 */
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, type ReactNode } from "react";
import { elapsed, pointAlong, splitAt, type LatLon, type Route } from "../lib/geo";

export type Vehicle = "plane" | "ship" | "truck";

export interface MapPlace {
  id: string;
  lat: number;
  lon: number;
  label: string;
  /** Popup body; a function is evaluated each time the popup opens (e.g. a live clock). */
  detail?: string | (() => string);
  kind?: "origin" | "destination" | "hub";
  /** Show the label permanently instead of on hover. */
  pinned?: boolean;
}

export interface MapLane {
  id: string;
  route: Route;
  vehicle?: Vehicle;
  /** Live window: the vehicle moves from departAt to arriveAt (epoch ms). */
  departAt?: number;
  arriveAt?: number;
  /** Fixed position (0–1) when there is no live window. Omit to draw the route only. */
  progress?: number;
  /** Tooltip on the vehicle. */
  label?: string;
  hot?: boolean;
}

export type Tone = "light" | "dark" | "auto";

export interface LiveMapProps {
  label: string;
  lanes?: MapLane[];
  places?: MapPlace[];
  tone?: Tone;
  /** Place id to fly to and open. */
  focus?: string;
  /** What the initial view frames. */
  fit?: "lanes" | "places";
  fitLabel?: string;
  className?: string;
  children?: ReactNode;
}

/*
 * Basemap: Esri Light/Dark Gray Canvas, which needs no API key. For high-traffic production use,
 * register a free ArcGIS Location Platform key (or swap in Stadia / MapTiler tiles) and change these two URLs.
 */
const TILES = {
  light: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  dark: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
};
const ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const ICONS: Record<Vehicle, string> = {
  plane:
    '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
  ship:
    '<path d="M3 18c1.5 1.3 3 1.3 4.5 0s3-1.3 4.5 0 3 1.3 4.5 0 3-1.3 4.5 0"/><path d="M5 15 4 11h16l-1 4"/><path d="M8 11V7h8v4M12 4v3"/>',
  truck:
    '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
};

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const themeTone = (): "light" | "dark" => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function laneFraction(l: MapLane, now: number): number | null {
  if (l.departAt !== undefined && l.arriveAt !== undefined) return elapsed(l.departAt, l.arriveAt, now);
  return l.progress ?? null;
}

function vehicleIcon(v: Vehicle, hot: boolean) {
  const html = `<span class="lm-vehicle lm-vehicle--${v}${hot ? " is-hot" : ""}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[v]}</svg></span>`;
  return L.divIcon({ html, className: "lm-vehicle-wrap", iconSize: [30, 30], iconAnchor: [15, 15] });
}

export default function LiveMap({ label, lanes = [], places = [], tone = "auto", focus, fit = "lanes", fitLabel = "Fit route", className = "", children }: LiveMapProps) {
  const el = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const bounds = useRef<L.LatLngBounds | null>(null);
  const markers = useRef<Record<string, L.CircleMarker>>({});
  const framed = useRef("");

  // Create the map once.
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      worldCopyJump: true,
      minZoom: 1,
      zoomSnap: 0.25,
      dragging: !L.Browser.mobile,
      attributionControl: true,
    }).setView([20, 10], 1.5);
    L.control.zoom({ position: "topright" }).addTo(m);

    const FitControl = L.Control.extend({
      onAdd() {
        const b = L.DomUtil.create("button", "lm-fit");
        b.type = "button";
        b.textContent = fitLabel;
        L.DomEvent.disableClickPropagation(b);
        L.DomEvent.on(b, "click", () => bounds.current && m.flyToBounds(bounds.current, { padding: [56, 56], maxZoom: 6, animate: !reduceMotion() }));
        return b;
      },
    });
    new FitControl({ position: "topright" }).addTo(m);

    // Wheel-zoom only after the user engages with the map, so the page still scrolls past it.
    m.on("click focus", () => m.scrollWheelZoom.enable());
    m.on("mouseout blur", () => m.scrollWheelZoom.disable());

    tiles.current = L.tileLayer(TILES[tone === "auto" ? themeTone() : tone], {
      attribution: ATTRIBUTION,
      maxZoom: 16,
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;

    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the site theme when tone is "auto".
  useEffect(() => {
    const t = tiles.current;
    if (!t) return;
    if (tone !== "auto") {
      t.setUrl(TILES[tone]);
      return;
    }
    t.setUrl(TILES[themeTone()]);
    const mo = new MutationObserver(() => t.setUrl(TILES[themeTone()]));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, [tone]);

  // Draw routes, places and vehicles; keep vehicles moving.
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    markers.current = {};

    // Everything is drawn on the neighbouring world copies too, so a route that crosses the
    // Pacific (or the map's edge) stays continuous wherever the view is centred.
    const COPIES = [0, -360, 360];
    const shift = (path: LatLon[], k: number) => (k ? path.map(([a, b]) => [a, b + k] as LatLon) : path) as L.LatLngExpression[];
    const live: { lane: MapLane; done: L.Polyline[]; cars: L.Marker[] }[] = [];
    const now = Date.now();

    for (const lane of lanes) {
      const cls = lane.hot ? " is-hot" : "";
      const f = laneFraction(lane, now);
      const entry: (typeof live)[number] = { lane, done: [], cars: [] };
      for (const k of COPIES) {
        for (const leg of lane.route.legs) {
          L.polyline(shift(leg.path, k), { className: `lm-leg lm-leg--${leg.kind}${cls}`, interactive: false }).addTo(g);
        }
        if (f === null) continue;
        entry.done.push(L.polyline(shift(splitAt(lane.route.path, f)[0], k), { className: `lm-done${cls}`, interactive: false }).addTo(g));
        if (lane.vehicle) {
          const [lat, lon] = pointAlong(lane.route.path, f).at;
          const car = L.marker([lat, lon + k], { icon: vehicleIcon(lane.vehicle, !!lane.hot), keyboard: k === 0, title: lane.label, zIndexOffset: lane.hot ? 1000 : 0 }).addTo(g);
          if (lane.label) car.bindTooltip(lane.label, { direction: "top", offset: [0, -14], className: "lm-tip" });
          entry.cars.push(car);
        }
      }
      live.push(entry);
    }

    for (const p of places) {
      const big = p.kind === "origin" || p.kind === "destination";
      for (const k of COPIES) {
        const mk = L.circleMarker([p.lat, p.lon + k], { radius: big ? 7 : 4.5, className: `lm-place lm-place--${p.kind ?? "hub"}`, bubblingMouseEvents: false }).addTo(g);
        mk.bindTooltip(p.label, { permanent: !!p.pinned, direction: "top", offset: [0, -6], className: `lm-tip${p.pinned ? " lm-tip--pinned" : ""}` });
        if (p.detail) {
          const d = p.detail;
          mk.bindPopup(() => `<strong>${p.label}</strong><br>${typeof d === "function" ? d() : d}`, { className: "lm-popup" });
        }
        if (k === 0) markers.current[p.id] = mk;
      }
    }

    // Frame the view, but only when the set of routes changes: restyling a lane (hover) must not move the map.
    const pts: LatLon[] =
      fit === "lanes" && lanes.length ? lanes.flatMap((l) => l.route.path) : places.map((p) => [p.lat, p.lon] as LatLon);
    const key = `${fit}|${lanes.map((l) => l.id).join(",")}|${places.length}`;
    if (pts.length) {
      bounds.current = L.latLngBounds(pts as L.LatLngExpression[]);
      if (framed.current !== key) m.fitBounds(bounds.current, { padding: [56, 56], maxZoom: 6, animate: false });
      framed.current = key;
    }

    const moving = live.filter((x) => x.lane.departAt !== undefined && x.lane.arriveAt !== undefined);
    if (!moving.length) return;
    const tick = () => {
      const t = Date.now();
      for (const { lane, done, cars } of moving) {
        const f = laneFraction(lane, t) ?? 0;
        const travelled = splitAt(lane.route.path, f)[0];
        const [lat, lon] = pointAlong(lane.route.path, f).at;
        done.forEach((line, i) => line.setLatLngs(shift(travelled, COPIES[i])));
        cars.forEach((car, i) => car.setLatLng([lat, lon + COPIES[i]]));
      }
    };
    const id = window.setInterval(tick, 3000);
    return () => window.clearInterval(id);
  }, [lanes, places, fit]);

  // Fly to a place on request.
  useEffect(() => {
    const m = map.current;
    const mk = focus ? markers.current[focus] : undefined;
    if (!m || !mk) return;
    const at = mk.getLatLng();
    if (reduceMotion()) m.setView(at, 5);
    else m.flyTo(at, 5, { duration: 1.2 });
    mk.openPopup();
  }, [focus, places]);

  return (
    <div className={`lm ${className}`} role="region" aria-label={label}>
      <div ref={el} className="lm__canvas" />
      {children && <div className="lm__overlay">{children}</div>}
    </div>
  );
}
