/**
 * Language-independent site data (ids, numbers, coordinates, contact details).
 * All user-visible text lives in src/i18n/*.ts.
 */

import type { RegionId } from "./lib/lanes";

export const CONTACT = {
  phone: "+1 (555) 010-0177",
  phoneHref: "tel:+15550100177",
  email: "hello@solmarcargo.example",
};

/** Keys into t.services.items, in the order they are shown. */
export const SERVICES = ["ocean", "air", "road", "customs", "warehouse", "scm"];

/** Sample figures for the demo. Order matches t.statLabels. */
export const STATS = [
  { value: 12000, suffix: "+" },
  { value: 85, suffix: "+" },
  { value: 98, suffix: "%" },
  { value: 15, suffix: "+" },
  { value: 3000, suffix: "+" },
];

/** `id` matches REGION_LIST in lib/estimate.ts and t.reach.regions; `tz` is the time zone of its main gateway. */
export const REGIONS: { id: RegionId; tz: string }[] = [
  { id: "na", tz: "America/New_York" },
  { id: "latam", tz: "America/Bogota" },
  { id: "eu", tz: "Europe/Amsterdam" },
  { id: "af", tz: "Africa/Lagos" },
  { id: "me", tz: "Asia/Dubai" },
  { id: "apac", tz: "Asia/Shanghai" },
];

export const INCOTERMS: { code: string; sea: boolean }[] = [
  { code: "EXW", sea: false },
  { code: "FCA", sea: false },
  { code: "CPT", sea: false },
  { code: "CIP", sea: false },
  { code: "DAP", sea: false },
  { code: "DPU", sea: false },
  { code: "DDP", sea: false },
  { code: "FAS", sea: true },
  { code: "FOB", sea: true },
  { code: "CFR", sea: true },
  { code: "CIF", sea: true },
];

/** `id` keys into t.tools.cont.names. */
export const CONTAINERS = [
  { id: "c20", length: "5.9 m", width: "2.35 m", height: "2.39 m", volume: "≈ 33 m³", payload: "≈ 28,000 kg" },
  { id: "c40", length: "12.0 m", width: "2.35 m", height: "2.39 m", volume: "≈ 67 m³", payload: "≈ 26,700 kg" },
  { id: "c40hc", length: "12.0 m", width: "2.35 m", height: "2.69 m", volume: "≈ 76 m³", payload: "≈ 26,500 kg" },
];
