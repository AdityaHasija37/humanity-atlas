# Humanity Atlas

**How much of Earth's land does humanity need?** A land-use scenario dashboard. Choose how 8.3 billion people are housed and fed and how much forest is kept, and see the share of Earth's land it takes, which assumptions drive it, and why two scenarios differ.

**Live:** https://humanityatlas.vercel.app · **Dashboard:** https://humanityatlas.vercel.app/dashboard · **Case study:** [docs/product/CASE-STUDY.md](docs/product/CASE-STUDY.md)

> A what-if model, not a forecast. It's reproducible arithmetic on stated assumptions and dated FAO data.

![Landing page](docs/screenshots/landing.jpg)

| The short answer | The dashboard |
| --- | --- |
| ![Homes, cities and food and forest drawn as squares to scale](docs/screenshots/short-answer.jpg) | ![Dashboard overview](docs/screenshots/dashboard.jpg) |
| **Compare explains the gap** | **Dark theme** |
| ![Compare view](docs/screenshots/compare.jpg) | ![Dashboard in dark theme](docs/screenshots/dashboard-dark.jpg) |

## The answer, in short

At baseline (20-floor towers, 3.5 people per home, today's farmland and forest) it takes **59.4% of Earth's land**:
- Everyone's homes cover only 8,893 km².
- Cities need 140 times that.
- Food and forest are 99% of the total.

Grazing demand is the biggest lever, able to move the total by 45m km² on its own.

## Quick tour

- [Start on the landing page](https://humanityatlas.vercel.app). It explains the question and offers five starting questions.
- [Halve the grazing land](https://humanityatlas.vercel.app/dashboard?v=1&preset=lower-pasture). The total drops 10 points.
- [Everyone lives alone](https://humanityatlas.vercel.app/dashboard?v=1&preset=private-studio). It takes 4× the towers, but the total land doesn't change.
- [Compare scenarios](https://humanityatlas.vercel.app/dashboard?v=1&t=compare) to see each change's contribution.
- [Read the method](https://humanityatlas.vercel.app/dashboard?v=1&t=method) for every formula and source.

## How it's laid out

**Landing page (`/`).** Explains the project before you're dropped into a dashboard. It covers the question, the short answer (homes, then cities, then food and forest, with squares drawn to scale), an annotated screenshot of the dashboard, five starting questions that each open a preset, how the numbers are built, and links to the dashboard. Every number on it is computed by the same model, at build time.

**Dashboard (`/dashboard`).** One workspace. Assumptions sit on the left and stay put; the views change on the right. Links shared before the landing page existed (`/?v=1&…`) redirect here with their query intact.

| View | What it answers |
| --- | --- |
| **Overview** | The headline share of Earth's land, a stacked land budget against Earth's land (with the baseline underneath once you change something), four KPI tiles, a line-by-line breakdown with the formula for each line, and a ranked chart of which assumptions move the total most. Click a lever and the panel jumps to that control. |
| **Compare** | Pick up to four scenarios (presets, the current one, or ones you saved). Bars on one shared scale, a side-by-side table that greys out values matching the first column, and a waterfall that splits the difference between any two into the part each changed input explains, plus a combined effect for changes that only matter together. |
| **Map** | Any area as a true spherical cap on an Equal Earth map, compared with the closest country or city, or as two squares to scale. |
| **Method** | The approach, modelling decisions, every formula, each data point with its year, kind (observed, assumed, derived) and source, and what the model leaves out. |

The "What explains it" takeaways on the Overview are generated from the model (`src/lib/insights.ts`), not written by hand, so they stay true as you change inputs.

Other details: saved scenarios (stored in this browser), shareable URLs for every scenario and view, CSV and PNG export, light and dark themes, and a bottom-sheet assumptions panel on phones.

## How it evolved

1. **v1, a scroll story.** It read well once, but it was cluttered and hard to work with.
2. **v2, a dashboard.** One workspace with the answer first, assumptions always in reach, and colour used only for data.
3. **v3, a landing page.** It gives context before controls, because opening straight onto 14 sliders confused new visitors.

The [case study](docs/product/CASE-STUDY.md) covers the reasoning behind each step.

## Model

All formulas live in `src/lib/model.ts` as pure functions. Values are only rounded for display, in `src/lib/format.ts`.

```
homes            = ceil(population / peoplePerHome)
towers           = ceil(homes / (floors × unitsPerFloor))        // one ceiling, on the aggregate
grossFloorM2     = homes × homeAreaM2 × commonSpaceMultiplier
footprintKm2     = grossFloorM2 / floors / 1e6
districtKm2      = footprintKm2 × siteMultiplier
urbanKm2         = max(districtKm2, population × urbanM2PerPerson / 1e6)   // a floor, not a sum
croplandKm2      = baselineCrop × cropDemand / cropYield
pastureKm2       = baselinePasture × pastureDemand / pastureProductivity
forestKm2        = baselineForest × forestTarget                  // preservation target
overlapKm2       = min(urbanKm2 × urbanForestShare, forestKm2)    // counted once
totalKm2         = urban + cropland + pasture + forest − overlap
```

Default (Baseline, latest bundle): 2,371,428,572 homes, 33,877,552 towers, 8,893 km² of footprint, 1,245,000 km² urban, **88,520,500 km² total (59.4% of land)**.

**Audit note.** The spec's audit table lists 33,877,551 towers. Its own ceiling rule gives `ceil(2,371,428,572 / 70) = ceil(33,877,551.03) = 33,877,552`. The app follows the rule, and a unit test documents the difference.

**Why sharing homes doesn't shrink the city.** With the 150 m²/person allowance, the city-wide allowance (1.245m km²) is far larger than the housing districts (35,571 km²), so it sets urban area. Switching to studios multiplies towers by 4 but leaves total land unchanged. The Overview says so in plain language, and the Compare waterfall shows household size contributing nothing.

## Data provenance

`src/data/baselines.ts` holds every constant with its unit, year, source URL and kind (`observation` / `assumption` / `derived`). Unit conversion: **km² = ha ÷ 100**.

| Bundle | Agriculture | Cropland | Pasture | Forest | Notes |
| --- | --- | --- | --- | --- | --- |
| Latest (default) | 46.0m (FAO 2024) | 16.0m (2023 anchor) | 30.0m (derived remainder) | 41.4m (FAO FRA 2025) | Mixed vintage, labeled on screen |
| FAO 2023 | 48.0m | 16.0m | 32.0m | 40.5m | Single year |

I checked these against the live FAO pages on 13 Nov 2026:
- FAO, *Land statistics 2001–2024* (17 Jul 2026): 4.6 billion ha agricultural land in 2024.
- FAO, *Land statistics 2001–2023* (19 Jun 2025): 4.8b ha agricultural, ~1.6b ha cropland, 3.2b ha pasture, 4.05b ha forest.
- FAO, *Global Forest Resources Assessment 2025*: ~4.14b ha forest.

Comparator areas (`src/data/comparators.ts`) are CIA World Factbook total areas for countries and admin-boundary areas for cities. They're reference values for scale only.

Earth's land (148.94m km²) is an approximate denominator. Unallocated land is never presented as habitable, contiguous or buildable.

**Not modeled:** climate, emissions, water, dietary health, biodiversity, costs, crop suitability, site selection or engineering.

## Design decisions

- **A dashboard, not a scroll story.** The first version was a long narrative page. It read well once, but you couldn't work with it. This version puts the answer at the top and keeps every assumption one click away.
- **Context before controls.** Opening straight onto 14 sliders was confusing, so a short landing page explains the question and the dashboard first, and offers starting questions instead of a blank slate.
- **Answer first, then the why.** The Overview reads top to bottom as: how much land, what explains it, what it's made of, what would change it.
- **Colour is for data only.** The interface is neutral; the five land-use colours are the only colour on screen. They were checked with a colour-vision validator in both themes (worst adjacent pair ΔE 9.9 light, 12.3 dark, normal-vision ΔE ≥ 16). Two light fills fall below 3:1 contrast, so every chart has a legend with values and a table or text alternative.
- **Neutral deltas.** Changes show direction and size without green/red, because using less land isn't automatically better.
- **Custom SVG/HTML charts** for exact control: nothing clips past Earth's land, overshoot is marked with a dashed line, and the bundle stays small.
- **Map.** Natural Earth 1:110m (`world-atlas`) is loaded on demand and drawn with `d3-geo` on Equal Earth. The overlay is a true spherical cap, `θ = acos(1 − A / 2πR²)`, so its area is right anywhere on the globe.
- **Static.** No server or live fetches. Both pages are prerendered, and the landing page computes its numbers at build time.

## Accessibility

- Every control has a label, a number field and a slider with a spoken value. Help text appears when a control has focus.
- Charts have text alternatives, legends with values, and tables. Tooltips add detail; they never carry information that isn't elsewhere.
- Themes follow the OS setting until you pick one. `prefers-reduced-motion` turns off transitions.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000 (landing) and /dashboard
npm test             # 39 Vitest unit tests (model, URL state, insights, saved scenarios, export)
npm run test:e2e     # 20 Playwright tests, desktop and mobile
npm run check        # typecheck + lint + unit tests + build
```

## Deploy (Vercel)

The default demo has no server dependency.

```bash
npx vercel@latest deploy --prod
```

Or import the repo in Vercel. The framework preset is Next.js, and no environment variables are needed.

## Structure

```
src/data/baselines.ts           dated source constants, bundles, provenance
src/data/presets.ts             six starting points as overrides on the baseline
src/data/comparators.ts         reference areas for scale
src/lib/model.ts                pure calculator, segments, sensitivity, compare attribution, geometry, CSV
src/lib/insights.ts             generated takeaways
src/lib/schema.ts               control specs, Zod validation, clamping, versioned URL encode/decode
src/lib/saved.ts                saved scenarios (localStorage, validated on read)
src/lib/format.ts               display-only formatting
src/lib/export.ts               PNG summary + CSV download
src/app/page.tsx                landing page route
src/app/dashboard/page.tsx      dashboard route
src/components/landing.tsx      landing page (server component)
src/components/dashboard.tsx    state, URL sync, header, layout, mobile sheet
src/components/theme.tsx        light/dark toggle
src/components/tokens.ts        shared class names and land-use colours
src/components/assumptions-panel.tsx
src/components/overview.tsx | compare-view.tsx | map-view.tsx | method-view.tsx
tests/                          unit tests
docs/product/CASE-STUDY.md      product case study
docs/screenshots/               README and case-study images
e2e/smoke.spec.ts               Playwright smoke tests
```

## Case study

The full write-up covers the problem, the model, what the data shows, how the product evolved, the design decisions, validation and what's next. It's in [docs/product/CASE-STUDY.md](docs/product/CASE-STUDY.md).
