import { describe, expect, it } from "vitest";
import { PORTS, SEA_EDGES, SEA_NODES, elapsed, seaNodes } from "./geo";
import { GATEWAYS, HUB, demoShipment, networkLanes, regionKm } from "./lanes";

describe("sea-lane network", () => {
  it("only references known nodes", () => {
    for (const [a, b] of SEA_EDGES) {
      expect(SEA_NODES[a], a).toBeDefined();
      expect(SEA_NODES[b], b).toBeDefined();
    }
    for (const p of Object.values(PORTS)) expect(SEA_NODES[p.node]).toBeDefined();
  });

  it("reaches every SolMar gateway from Miami, through the canals where they should", () => {
    for (const g of GATEWAYS) {
      const chain = seaNodes(PORTS[HUB.id].node, PORTS[g.id].node);
      expect(chain[chain.length - 1]).toBe(PORTS[g.id].node);
    }
    expect(seaNodes(PORTS.mia.node, PORTS.lgb.node)).toEqual(expect.arrayContaining(["panC", "panP"]));
    expect(seaNodes(PORTS.mia.node, PORTS.dxb.node)).toEqual(expect.arrayContaining(["gibW", "psA", "bab"]));
  });
});

describe("demo shipments", () => {
  it("keep the documented stage for each demo number", () => {
    expect(demoShipment("SM-480102").stage).toBe(1);
    expect(demoShipment("SM-480103").stage).toBe(2);
    expect(demoShipment("SM-480166").stage).toBe(3);
    expect(demoShipment("SM-480101").stage).toBe(4);
  });

  it("always run through the Miami hub, with ordered times", () => {
    for (let i = 480100; i < 480160; i++) {
      const s = demoShipment(`SM-${i}`, Date.UTC(2026, 11, 1));
      expect([s.origin.id, s.destination.id]).toContain(HUB.id);
      expect(s.origin.id).not.toBe(s.destination.id);
      expect([...s.times].sort((a, b) => a - b)).toEqual(s.times);
      expect(s.arriveAt).toBeGreaterThan(s.departAt);
      expect(s.etaMs).toBeGreaterThan(s.times[3]);
    }
  });

  it("places an in-transit shipment part-way along its route", () => {
    const now = Date.UTC(2026, 11, 1);
    const s = demoShipment("SM-480100", now);
    const f = elapsed(s.departAt, s.arriveAt, now);
    expect(f).toBeGreaterThan(0);
    expect(f).toBeLessThanOrEqual(1);
  });
});

describe("distances", () => {
  it("uses sailing distance by sea and the great circle by air", () => {
    expect(regionKm("ocean", "na", "eu")).toBeGreaterThan(regionKm("air", "na", "eu"));
    expect(regionKm("air", "na", "eu")).toBeGreaterThan(7000);
    expect(regionKm("air", "na", "eu")).toBeLessThan(8500);
  });
  it("draws a lane to every partner gateway", () => {
    expect(networkLanes()).toHaveLength(GATEWAYS.length - 1);
  });
});
