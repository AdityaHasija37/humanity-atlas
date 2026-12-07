"use client";

import { useEffect, useMemo, useState } from "react";
import { geoCircle, geoEqualEarth, geoGraticule10, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import { COMPARATORS, comparatorById, nearestComparator } from "@/data/comparators";
import { EARTH_RADIUS_KM } from "@/data/baselines";
import { capAngularRadiusDeg, circleRadiusKm, squareEdgeKm, type ScenarioResult } from "@/lib/model";
import { fmtInt, fmtKm2, fmtRatio, sig } from "@/lib/format";
import { Card, Segmented } from "./ui";

type MetricId = "footprint" | "district" | "urban" | "agriculture" | "total";

const METRICS: { id: MetricId; label: string; color: string; get: (r: ScenarioResult) => number }[] = [
  { id: "footprint", label: "Tower footprint", color: "var(--c-residential)", get: (r) => r.residentialBuildingFootprintKm2 },
  { id: "district", label: "Homes and grounds", color: "var(--c-residential)", get: (r) => r.residentialDistrictKm2 },
  { id: "urban", label: "City land", color: "var(--c-urban)", get: (r) => r.urbanAreaKm2 },
  { id: "agriculture", label: "Food land", color: "var(--c-pasture)", get: (r) => r.agricultureKm2 },
  { id: "total", label: "Total land", color: "var(--text)", get: (r) => r.totalAllocatedKm2 },
];

/** ISO 3166-1 numeric codes used by world-atlas, for highlighting the comparator country. */
const ISO_NUMERIC: Record<string, string> = {
  "puerto-rico": "630",
  belgium: "056",
  netherlands: "528",
  uk: "826",
  germany: "276",
  egypt: "818",
  "south-africa": "710",
  india: "356",
  australia: "036",
  brazil: "076",
  usa: "840",
  russia: "643",
};

const CENTERS: { id: string; label: string; lonlat: [number, number] }[] = [
  { id: "sahara", label: "Sahara", lonlat: [12, 22] },
  { id: "central-asia", label: "Central Asia", lonlat: [70, 45] },
  { id: "amazon", label: "Amazon basin", lonlat: [-60, -5] },
  { id: "north-america", label: "North America", lonlat: [-100, 42] },
  { id: "australia", label: "Australia", lonlat: [134, -25] },
];

type CountriesTopo = Topology<{ countries: GeometryCollection; land: GeometryCollection }>;
type Countries = FeatureCollection<Geometry, { name?: string }>;

const select = "h-8 rounded-lg border border-line bg-surface px-2 text-sm text-fg";

export function MapView({ r }: { r: ScenarioResult }) {
  const [metric, setMetric] = useState<MetricId>("total");
  const [view, setView] = useState<"globe" | "squares">("globe");
  const [compId, setCompId] = useState("auto");
  const [center, setCenter] = useState<[number, number]>(CENTERS[0].lonlat);
  const [countries, setCountries] = useState<Countries | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let live = true;
    import("world-atlas/countries-110m.json")
      .then((m) => {
        const topo = (m.default ?? m) as unknown as CountriesTopo;
        if (live) setCountries(feature(topo, topo.objects.countries) as unknown as Countries);
      })
      .catch(() => live && setLoadError(true));
    return () => {
      live = false;
    };
  }, []);

  const m = METRICS.find((x) => x.id === metric)!;
  const area = m.get(r);
  const comp = compId === "auto" ? nearestComparator(area) : comparatorById(compId)!;
  const capDeg = capAngularRadiusDeg(area);
  const capSurfaceKm = capDeg === null ? null : (capDeg * Math.PI * EARTH_RADIUS_KM) / 180;

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card
        title={
          <>
            {m.label} is {fmtKm2(area)}, about {fmtRatio(area / comp.areaKm2)} {area < comp.areaKm2 ? "of " : ""}{comp.name}
          </>
        }
        subtitle="A circle with the same area, drawn on an equal-area map. It shows size, not a real place."
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-fg-3">
            Area
            <select value={metric} onChange={(e) => setMetric(e.target.value as MetricId)} className={select}>
              {METRICS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-fg-3">
            Compared with
            <select value={compId} onChange={(e) => setCompId(e.target.value)} className={select}>
              <option value="auto">Closest in size</option>
              {COMPARATORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {view === "globe" && (
            <label className="flex flex-col gap-1 text-xs text-fg-3">
              Centred on
              <select
                className={select}
                onChange={(e) => {
                  const c = CENTERS.find((x) => x.id === e.target.value);
                  if (c) setCenter(c.lonlat);
                }}
              >
                {CENTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="ml-auto">
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "globe", label: "Map" },
                { value: "squares", label: "Squares" },
              ]}
            />
          </div>
        </div>

        <div className="mt-4">
          {view === "globe" ? (
            <Globe countries={countries} loadError={loadError} capDeg={capDeg} center={center} onCenter={setCenter} color={m.color} highlightIso={ISO_NUMERIC[comp.id]} />
          ) : (
            <Squares a={{ label: m.label, km2: area, color: m.color }} b={{ label: comp.name, km2: comp.areaKm2 }} />
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Circle radius on a flat plane" value={`${fmtInt(circleRadiusKm(area))} km`} note="√(area ÷ π)" />
        <Stat label="Square with the same area" value={`${fmtInt(squareEdgeKm(area))} km a side`} note="√area" />
        <Stat
          label="Circle radius on the globe"
          value={capDeg === null ? "Larger than Earth" : `${fmtInt(capSurfaceKm!)} km`}
          note={capDeg === null ? "" : `a spherical cap of ${sig(capDeg, 3)}°`}
        />
      </div>
      <p className="text-xs leading-relaxed text-fg-3">
        Equal Earth keeps areas true but bends shapes near the edges. {comp.name} is {fmtInt(comp.areaKm2)} km² ({comp.boundary.toLowerCase()}, {comp.source}). Country outlines from Natural Earth 1:110m.
      </p>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <section aria-label={label} className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <p className="text-xs text-fg-3">{label}</p>
      <p className="tnum mt-1 text-lg font-semibold text-fg">{value}</p>
      {note && <p className="mt-0.5 text-[11px] text-fg-3">{note}</p>}
    </section>
  );
}

function Globe({
  countries,
  loadError,
  capDeg,
  center,
  onCenter,
  color,
  highlightIso,
}: {
  countries: Countries | null;
  loadError: boolean;
  capDeg: number | null;
  center: [number, number];
  onCenter: (c: [number, number]) => void;
  color: string;
  highlightIso?: string;
}) {
  const W = 960;
  const H = 480;
  const projection = useMemo(() => geoEqualEarth().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" }), []);
  const path = useMemo(() => geoPath(projection), [projection]);
  const sphere = path({ type: "Sphere" }) ?? "";
  const grat = useMemo(() => path(geoGraticule10()) ?? "", [path]);
  const circle = capDeg === null ? sphere : (path(geoCircle().center(center).radius(Math.max(capDeg, 0.15)).precision(2)()) ?? "");
  const highlight = countries?.features.find((f) => String((f as Feature).id) === highlightIso);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full cursor-crosshair"
        role="img"
        aria-label="Equal-area world map with a circle of the selected area. Click the map to move the circle."
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          const ll = projection.invert?.([((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]);
          if (ll && Number.isFinite(ll[0]) && Number.isFinite(ll[1])) onCenter([ll[0], ll[1]]);
        }}
      >
        <path d={sphere} fill="var(--surface-2)" stroke="var(--border-strong)" />
        <path d={grat} fill="none" stroke="var(--border)" strokeWidth={0.6} />
        {countries?.features.map((f, i) => (
          <path key={i} d={path(f) ?? ""} fill={f === highlight ? "color-mix(in srgb, var(--c-urban) 45%, var(--track))" : "var(--track)"} stroke="var(--surface)" strokeWidth={0.6} />
        ))}
        {!countries && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fontSize={15} fill="var(--text-3)">
            {loadError ? "The map didn't load. The numbers below still apply." : "Loading map…"}
          </text>
        )}
        <path d={circle} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={2} />
      </svg>
      <figcaption className="mt-2 text-xs text-fg-3">{highlight ? "Shaded: the country it's compared with. " : ""}Click anywhere to move the circle. Its area stays the same.</figcaption>
    </figure>
  );
}

function Squares({ a, b }: { a: { label: string; km2: number; color: string }; b: { label: string; km2: number } }) {
  const W = 640;
  const H = 300;
  const maxEdge = Math.max(squareEdgeKm(a.km2), squareEdgeKm(b.km2));
  const px = (km2: number) => Math.max(2, (squareEdgeKm(km2) / maxEdge) * (H - 50));
  const ea = px(a.km2);
  const eb = px(b.km2);
  const baseY = H - 30;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${a.label} ${fmtKm2(a.km2)} versus ${b.label} ${fmtKm2(b.km2)}, as squares to scale`}>
        <line x1={20} x2={W - 20} y1={baseY} y2={baseY} stroke="var(--border-strong)" />
        <rect x={60} y={baseY - ea} width={ea} height={ea} fill={a.color} fillOpacity={0.25} stroke={a.color} strokeWidth={2} rx={2} />
        <text x={60} y={baseY + 20} fontSize={13} fill="var(--text-2)">
          {a.label}, {fmtInt(squareEdgeKm(a.km2))} km a side
        </text>
        <rect x={W / 2 + 40} y={baseY - eb} width={eb} height={eb} fill="var(--c-urban)" fillOpacity={0.25} stroke="var(--c-urban)" strokeWidth={2} rx={2} />
        <text x={W / 2 + 40} y={baseY + 20} fontSize={13} fill="var(--text-2)">
          {b.label}, {fmtInt(squareEdgeKm(b.km2))} km a side
        </text>
      </svg>
      <figcaption className="mt-1 text-xs text-fg-3">The two squares are to scale with each other.</figcaption>
    </figure>
  );
}
