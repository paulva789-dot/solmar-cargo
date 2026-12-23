import { lazy, Suspense, useMemo } from "react";
import { useI18n } from "../i18n";
import { PORTS } from "../lib/geo";
import { GATEWAYS, HUB, demoShipment, networkLanes, type DemoShipment, type RegionId } from "../lib/lanes";
import type { MapLane, MapPlace, Tone } from "./LiveMap";

// Leaflet is only downloaded when a map is actually rendered.
const LiveMap = lazy(() => import("./LiveMap"));

const Loading = ({ className }: { className: string }) => <div className={`lm lm--loading ${className}`} aria-hidden="true" />;

/** In-transit demo shipments shown moving on the reach map. */
const NETWORK_REFS = ["SM-480203", "SM-480207", "SM-480225", "SM-480229", "SM-480100"];

const gatewayPlaces = (pin: Set<string>): MapPlace[] =>
  GATEWAYS.map((g) => ({
    id: g.id,
    lat: PORTS[g.id].at[0],
    lon: PORTS[g.id].at[1],
    label: g.city,
    kind: g.id === HUB.id ? "origin" : "hub",
    pinned: pin.has(g.id),
  }));

/** Live map of one tracked shipment. */
export function ShipmentMap({ shipment }: { shipment: DemoShipment }) {
  const { t } = useI18n();
  const { lanes, places } = useMemo(() => {
    const s = shipment;
    const lanes: MapLane[] = [
      { id: s.ref, route: s.route, vehicle: s.mode === "air" ? "plane" : "ship", departAt: s.departAt, arriveAt: s.arriveAt, label: s.ref, hot: true },
    ];
    const path = s.route.path;
    const places: MapPlace[] = [
      { id: "from", lat: path[0][0], lon: path[0][1], label: s.origin.city, kind: "origin", pinned: true },
      { id: "to", lat: path[path.length - 1][0], lon: path[path.length - 1][1], label: s.destination.city, kind: "destination", pinned: true },
    ];
    return { lanes, places };
  }, [shipment]);

  return (
    <Suspense fallback={<Loading className="lm--tracker" />}>
      <LiveMap label={t.tracker.mapAria(shipment.origin.city, shipment.destination.city)} lanes={lanes} places={places} fitLabel={t.map.fit} className="lm--tracker">
        {shipment.stage === 3 && (
          <span className="lm-live">
            <i aria-hidden="true" /> {t.map.live}
          </span>
        )}
      </LiveMap>
    </Suspense>
  );
}

/** Reach map: lanes from the Miami hub, highlighted by region, with demo shipments moving live. */
export function NetworkMap({ active, tone = "dark" }: { active: string | null; tone?: Tone }) {
  const { t } = useI18n();
  const base = useMemo(() => networkLanes(), []);
  const moving = useMemo(() => NETWORK_REFS.map((r) => demoShipment(r)), []);

  const { lanes, places } = useMemo(() => {
    const hot = (r: RegionId) => active === r;
    const lanes: MapLane[] = [
      ...base.map((l) => ({ id: l.id, route: l.route, hot: hot(l.region) })),
      ...moving.map((s) => ({
        id: s.ref,
        route: s.route,
        vehicle: s.mode === "air" ? ("plane" as const) : ("ship" as const),
        departAt: s.departAt,
        arriveAt: s.arriveAt,
        label: `${s.ref} · ${s.origin.city} → ${s.destination.city}`,
      })),
    ];
    const pin = new Set(GATEWAYS.filter((g) => g.id === HUB.id || (active && g.region === active)).map((g) => g.id));
    return { lanes, places: gatewayPlaces(pin) };
  }, [active, base, moving]);

  return (
    <Suspense fallback={<Loading className="lm--dark lm--reach" />}>
      <LiveMap label={t.reach.mapAria} lanes={lanes} places={places} tone={tone} fit="places" fitLabel={t.map.fit} className="lm--dark lm--reach">
        <span className="lm-live">
          <i aria-hidden="true" /> {t.map.live}
        </span>
      </LiveMap>
    </Suspense>
  );
}
