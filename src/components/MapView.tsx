import { Component, lazy, Suspense, useMemo, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { PORTS, type LatLon } from "../lib/geo";
import { GATEWAYS, HUB, REGION_GATEWAY, demoShipment, networkLanes, type DemoShipment, type RegionId } from "../lib/lanes";
import type { Frame, MapLane, MapPlace } from "./LiveMap";

// Leaflet is only downloaded when a map is actually rendered.
const LiveMap = lazy(() => import("./LiveMap"));

/** If the map cannot be downloaded or drawn, the rest of the page must keep working. */
class Safe extends Component<{ instead: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

/** In-transit demo shipments shown moving on the map. */
const NETWORK_REFS = ["SM-480166", "SM-480207", "SM-480225", "SM-480148", "SM-480131"];

const toLane = (s: DemoShipment, hot: boolean): MapLane => ({
  id: s.ref,
  route: s.route,
  vehicle: s.mode === "air" ? "plane" : "ship",
  departAt: s.departAt,
  arriveAt: s.arriveAt,
  label: `${s.ref}: ${s.origin.city} → ${s.destination.city}`,
  hot,
});

/** One tracked shipment, one highlighted region, or the whole network. */
export function SeaMap({
  shipment,
  region,
  onPick,
  children,
}: {
  shipment: DemoShipment | null;
  region: RegionId | null;
  onPick: (ref: string) => void;
  children?: ReactNode;
}) {
  const { t, lang } = useI18n();
  const base = useMemo(() => networkLanes(), []);
  const moving = useMemo(() => NETWORK_REFS.map((r) => demoShipment(r)), []);

  const { lanes, places, frame } = useMemo((): { lanes: MapLane[]; places: MapPlace[]; frame: Frame | null } => {
    if (shipment) {
      const path = shipment.route.path;
      const from = path[0];
      const to = path[path.length - 1];
      return {
        lanes: [toLane(shipment, true)],
        places: [
          { id: "from", lat: from[0], lon: from[1], label: shipment.origin.city, kind: "origin", pinned: true, below: from[0] < to[0] },
          { id: "to", lat: to[0], lon: to[1], label: shipment.destination.city, kind: "destination", pinned: true, below: to[0] <= from[0] },
        ],
        frame: { key: shipment.ref, points: path },
      };
    }
    const lanesInRegion = base.filter((l) => l.region === region);
    // The main gateway of each region is named; the rest of a region's ports are named when it is chosen.
    const main = new Set<string>(Object.values(REGION_GATEWAY));
    return {
      lanes: [
        ...base.map((l) => ({ id: l.id, route: l.route, hot: l.region === region })),
        ...moving.map((s) => toLane(s, false)),
      ],
      places: GATEWAYS.map((g) => ({
        id: g.id,
        lat: PORTS[g.id].at[0],
        lon: PORTS[g.id].at[1],
        label: g.city,
        kind: g.id === HUB.id ? "origin" : "hub",
        pinned: region ? g.region === region || g.id === HUB.id : main.has(g.id),
        below: PORTS[g.id].at[0] < PORTS[HUB.id].at[0],
      })),
      frame: region ? { key: region, points: lanesInRegion.flatMap((l): LatLon[] => l.route.path) } : null,
    };
  }, [shipment, region, base, moving]);

  const label = shipment ? t.tracker.mapAria(shipment.origin.city, shipment.destination.city) : t.reach.mapAria;
  return (
    <Safe
      instead={
        <div className="lm">
          <p className="lm__off" role="status">
            {t.map.failed}
          </p>
          <div className="lm__overlay">{children}</div>
        </div>
      }
    >
      <Suspense fallback={<div className="lm" aria-hidden="true" />}>
        <LiveMap key={lang} label={label} lanes={lanes} places={places} frame={frame} sunLabel={t.map.sun} onPick={onPick}>
          {children}
        </LiveMap>
      </Suspense>
    </Safe>
  );
}
