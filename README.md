# SolMar Cargo — Website

A marketing site for a freight-forwarding company with a **live map of the sea**: real coastlines, the real day and night line, and demo shipments moving along sea lanes. Built with **React 18 + TypeScript + Vite** and Leaflet. No UI framework, no map key, no tile server.

> **Demo project.** "SolMar Cargo" is a fictional brand. Contact details use reserved fictional values (`.example` domain, `555-01xx` phone), testimonials and company figures are sample text, and tracking data and estimator rates are demonstration values. It is not affiliated with any real company.

## The idea

SolMar means *sun and sea*, so the page is one day at the coast. The half sun on the horizon is the shape (logo, hero, FAQ, contact). A tracked shipment is shown as the sun crossing the sky: it rises when the cargo is received and sets when it arrives. Coral is used for the sun and the main action, and for nothing else.

## Features

| Area | What it does |
| --- | --- |
| **Live sea map** | Demo shipments move in real time along sea lanes and flight paths. The night shade and the sun are calculated from the current time. Choose a shipment to follow it, or a region to see its routes and local time. |
| **Shipment tracker** | Reference validation, timeline with real places and dates, the map framed on the route, recent searches, shareable links (`?track=SM-480166`). Uses demo data, see [Connecting real data](#connecting-real-data). |
| **Rate estimator** | Ocean / air / road indicative price range and transit window between six world regions, priced on route distance through each region's gateway port, with volumetric / revenue-ton logic and road-availability rules. Pre-fills the quote form. |
| **Volumetric weight calculator** | `L × W × H ÷ 6000` per piece vs. actual weight → chargeable weight. |
| **Container guide** | 20' / 40' / 40' HC dimensions and payloads. |
| **Quote request** | Validated form that writes the request as an email and opens the visitor's own email app. Nothing is sent from the page. |
| **Incoterms® 2020 explorer** | All 11 terms, filterable by transport mode. |
| **Multi-language** | English, Spanish and French. Detects the browser language, remembers the choice, updates `<html lang>`, page title and number/date/currency formats. |
| **Dark / light theme** | Morning and night. Follows the system preference, remembers the choice. |
| **Accessibility** | Skip link, ARIA tabs, native dialog and disclosure elements, keyboard-operable map markers, visible focus, `prefers-reduced-motion` support. |

## Getting started

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run typecheck  # strict TypeScript
npm run build      # production build in dist/
```

Requires Node 18+.

## Project structure

```
src/
  App.tsx                 page composition + theme + quote dialog state
  data.ts                 language-independent data (ids, numbers, contact)
  i18n/                   dict.ts (typed shape), en.ts / es.ts / fr.ts, provider + useI18n()
  hooks.ts                useTheme
  types.ts                shared types
  lib/estimate.ts         pure estimator logic (unit-tested)
  lib/geo.ts              sea-lane graph, routing, great circles, live position
  lib/lanes.ts            gateway ports, regional distances, demo shipments (unit-tested)
  lib/sun.ts              where the sun is overhead, and day or night at a place (unit-tested)
  components/
    Header.tsx            brand, navigation, language, theme
    Voyage.tsx            hero sky, tracker form, live map, regions, tracked shipment
    MapView.tsx           chooses what the map shows (all lanes, one region, one shipment)
    LiveMap.tsx           Leaflet map (lazy-loaded): coastlines, night, sun, moving vehicles
    SunArc.tsx            shipment progress as the sun crossing the sky
    Sections.tsx          services, about, process, testimonials, contact, footer
    Tools.tsx             estimator, volumetric calculator, container guide
    Resources.tsx         industries, Incoterms, FAQ
    QuoteModal.tsx        quote request form
  styles.css, map.css     design tokens and styles (light + dark)
```

## Adding or editing a language

All user-visible text lives in `src/i18n/`. `dict.ts` defines the `Dict` interface; each language file must satisfy it, so TypeScript flags any missing string. To add a language:

1. Copy `en.ts` to `xx.ts` and translate it.
2. Register it in `LANGS` (`dict.ts`), the `Lang` type, `DICTS` and `isLang` (`index.tsx`).
3. Run `npm test`: a test checks every dictionary has the same keys as English with no empty values.

## Connecting real data

Two pieces are intentionally front-end only and need a backend before production use:

1. **Tracking**: replace `demoShipment()` in `src/lib/lanes.ts` with a call to your tracking API (keep the `route`, `departAt` and `arriveAt` fields so the map can place the vehicle).
2. **Quote form**: replace the email link in `QuoteModal.tsx` with a POST to your API or an email/CRM service.

The estimator in `src/lib/estimate.ts` uses **illustrative** rates. Replace `RATES` / `TRANSIT` with your real rate cards, or call a rating service, before presenting figures to customers.

**Map data**: coastlines are [Natural Earth](https://www.naturalearthdata.com/) (public domain) through the `world-atlas` package and ship with the site. The simple outline loads first; a finer one is fetched when the visitor zooms in.

## Deployment

- **CI** (`.github/workflows/ci.yml`) runs type-check, tests and build on every push and PR.
- **GitHub Pages** (`.github/workflows/deploy.yml`) deploys `main` once Pages is set to *GitHub Actions* source in repo settings.
- The build uses a relative base path, so `dist/` also works on any static host (Netlify, Vercel, S3, etc.).

## License

MIT — see [LICENSE](LICENSE).

## Demo tracking numbers

Any 6–20 character reference works; the demo derives progress from it. These show each of the four stages, and are offered as one-click buttons under the tracker:

| Number | Shows |
| --- | --- |
| `SM-480102` | 1 of 4 — cargo received |
| `SM-480103` | 2 of 4 — customs cleared |
| `SM-480166` | 3 of 4 — in transit |
| `SM-480101` | 4 of 4 — out for delivery |

## The menu

The bottom of the header is the horizon (`src/components/Header.tsx`): the logo is the sun standing on it, the moon in the dark theme, and a small sun rises under the section you are in. On small screens the links are tabs at the bottom.
