"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { nearestComparator } from "@/data/comparators";
import { landSegments, type ScenarioResult, type Sensitivity } from "@/lib/model";
import { CONTROL_BY_KEY, type NumericKey } from "@/lib/schema";
import { fmtInput, fmtKm2, fmtPct, fmtShort, sig } from "@/lib/format";
import type { Insight } from "@/lib/insights";
import { Card, Delta, SEGMENTS, Swatch, TipRow, cx, useTip } from "./ui";

const pts = (n: number) => `${sig(n, 2)} pts`;
const km = (n: number) => fmtKm2(n);

export function Overview({
  r,
  base,
  changed,
  sens,
  notes,
  onFocusControl,
}: {
  r: ScenarioResult;
  base: ScenarioResult;
  changed: boolean;
  sens: Sensitivity[];
  notes: Insight[];
  onFocusControl: (k: NumericKey) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <Headline r={r} base={base} changed={changed} notes={notes} />
      <Kpis r={r} base={base} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Breakdown r={r} />
        <Levers r={r} sens={sens} onFocusControl={onFocusControl} />
      </div>
    </div>
  );
}

/* ---------- Headline: the answer, then what explains it ---------- */

function Headline({ r, base, changed, notes }: { r: ScenarioResult; base: ScenarioResult; changed: boolean; notes: Insight[] }) {
  const shown = notes.filter((n) => n.id !== "fit").slice(0, 3);
  return (
    <Card>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div>
          <p className="text-xs font-medium text-fg-3">Share of Earth&apos;s land this scenario needs</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="tnum text-5xl font-semibold tracking-tight text-fg" data-testid="headline-pct">
              {fmtPct(r.utilizationPct)}
            </span>
            {changed && (
              <span className="text-xs text-fg-3">
                <Delta value={r.utilizationPct - base.utilizationPct} format={pts} /> vs baseline {fmtPct(base.utilizationPct)}
              </span>
            )}
          </div>
          <p className="tnum mt-1 text-sm text-fg-2">
            {km(r.totalAllocatedKm2)} of {km(r.earthLandKm2)}
          </p>
          <div className="mt-3">
            {r.exceedsLand ? (
              <span role="alert" className="inline-flex items-center gap-1.5 rounded-full bg-warn-bg px-2.5 py-1 text-xs font-medium text-warn">
                <AlertTriangle size={13} aria-hidden /> Needs {km(-r.remainingKm2)} more than Earth has
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg-2">
                <CheckCircle2 size={13} aria-hidden className="text-forest" /> Fits, with {km(r.remainingKm2)} unallocated
              </span>
            )}
          </div>
        </div>
        <div className="lg:border-l lg:border-line lg:pl-6">
          <p className="text-xs font-medium text-fg-3">What explains it</p>
          <ul className="mt-2 space-y-2.5">
            {shown.map((n) => (
              <li key={n.id} className="flex gap-2.5 text-sm leading-relaxed text-fg-2">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-3" />
                {n.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        <BudgetBar r={r} label="This scenario" height="h-7" />
        {changed && <BudgetBar r={base} label="Baseline" height="h-2.5" muted scaleTo={Math.max(r.earthLandKm2, r.totalAllocatedKm2, base.totalAllocatedKm2)} />}
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-fg-2" aria-label="Legend">
          {landSegments(r).map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <Swatch color={SEGMENTS[s.id].color} />
              {SEGMENTS[s.id].label}
              <span className="tnum text-fg-3">{km(s.km2)}</span>
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <Swatch color="var(--track)" className="ring-1 ring-line-strong ring-inset" />
            Unallocated
            <span className="tnum text-fg-3">{r.exceedsLand ? "none" : km(r.remainingKm2)}</span>
          </li>
        </ul>
      </div>
    </Card>
  );
}

function BudgetBar({ r, label, height, muted, scaleTo }: { r: ScenarioResult; label: string; height: string; muted?: boolean; scaleTo?: number }) {
  const [tipRef, tipOn, tipNode] = useTip();
  const scale = scaleTo ?? Math.max(r.earthLandKm2, r.totalAllocatedKm2);
  const segs = landSegments(r);
  const earthAt = (100 * r.earthLandKm2) / scale;
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-fg-3">
        <span>{label}</span>
        {muted && <span className="tnum">{fmtPct(r.utilizationPct)}</span>}
      </div>
      <div ref={tipRef} className="relative">
        <div
          role="img"
          aria-label={`${label}: ${segs.map((s) => `${SEGMENTS[s.id].label} ${km(s.km2)}`).join(", ")}. Total ${fmtPct(r.utilizationPct)} of Earth's land.`}
          className={cx("flex w-full gap-[2px] overflow-hidden rounded-md bg-track", height, muted && "opacity-60")}
        >
          {segs.map((s) => (
            <div
              key={s.id}
              className="h-full transition-[width] duration-300 first:rounded-l-md"
              style={{ width: `${(100 * s.km2) / scale}%`, background: SEGMENTS[s.id].color, minWidth: s.km2 > 0 ? 2 : 0 }}
              {...tipOn(
                <span className="block min-w-[170px] space-y-1">
                  <TipRow color={SEGMENTS[s.id].color} label={SEGMENTS[s.id].label} value={km(s.km2)} />
                  <TipRow label="Share of Earth's land" value={fmtPct((100 * s.km2) / r.earthLandKm2)} />
                </span>,
              )}
            />
          ))}
        </div>
        {r.exceedsLand && (
          <div aria-hidden className="pointer-events-none absolute -top-1 -bottom-1 w-0 border-l-2 border-dashed border-warn" style={{ left: `${earthAt}%` }}>
            <span className="absolute top-full mt-1 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium text-warn">Earth&apos;s land</span>
          </div>
        )}
        {tipNode}
      </div>
      {r.exceedsLand && !muted && <div className="h-4" />}
    </div>
  );
}

/* ---------- KPI tiles ---------- */

function Kpis({ r, base }: { r: ScenarioResult; base: ScenarioResult }) {
  const comp = nearestComparator(r.residentialBuildingFootprintKm2);
  const tiles = [
    {
      label: "Towers to house everyone",
      color: SEGMENTS.residential.color,
      value: km(r.residentialBuildingFootprintKm2),
      delta: r.residentialBuildingFootprintKm2 - base.residentialBuildingFootprintKm2,
      foot: `${fmtShort(r.towerCount)} towers, about ${comp.name}`,
    },
    {
      label: "City land",
      color: SEGMENTS.urbanOther.color,
      value: km(r.urbanAreaKm2),
      delta: r.urbanAreaKm2 - base.urbanAreaKm2,
      foot: r.urbanBinding === "services" ? "Set by the per-person allowance" : "Set by housing",
    },
    {
      label: "Food land",
      color: SEGMENTS.cropland.color,
      value: km(r.agricultureKm2),
      delta: r.agricultureKm2 - base.agricultureKm2,
      foot: `Crops ${km(r.croplandKm2)}, pasture ${km(r.pastureKm2)}`,
    },
    {
      label: "Forest protected",
      color: SEGMENTS.forest.color,
      value: km(r.forestTargetKm2),
      delta: r.forestTargetKm2 - base.forestTargetKm2,
      foot: `${fmtPct(r.inputs.forestTargetFactor * 100, 0)} of today's forest`,
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {tiles.map((t) => (
        <section key={t.label} aria-label={t.label} className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-1.5 text-xs font-medium text-fg-3">
            <Swatch color={t.color} /> {t.label}
          </p>
          <p className="tnum mt-2 text-xl font-semibold tracking-tight text-fg sm:text-2xl">{t.value}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-fg-3">
            <span className="min-w-0">{t.foot}</span>
            {Math.abs(t.delta) > 1e-6 && <Delta value={t.delta} format={km} />}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ---------- Breakdown: how the total is built ---------- */

function Breakdown({ r }: { r: ScenarioResult }) {
  const i = r.inputs;
  const x = (n: number) => sig(n, 3);
  const rows: { label: string; value: number; formula: string; color?: string; indent?: boolean; tag?: string; negative?: boolean }[] = [
    { label: "City land", value: r.urbanAreaKm2, formula: "the larger of the two lines below", color: SEGMENTS.urbanOther.color },
    {
      label: "Homes and grounds",
      value: r.residentialDistrictKm2,
      formula: `${fmtShort(r.homeCount)} homes × ${i.homeAreaM2} m² × ${x(i.commonSpaceMultiplier)} ÷ ${i.floors} floors × ${x(i.siteMultiplier)} site`,
      indent: true,
      tag: r.urbanBinding === "housing" ? "sets city size" : undefined,
    },
    {
      label: "City allowance",
      value: r.urbanServiceFloorKm2,
      formula: `${fmtShort(i.population)} people × ${i.urbanM2PerPerson} m²`,
      indent: true,
      tag: r.urbanBinding === "services" ? "sets city size" : undefined,
    },
    { label: "Cropland", value: r.croplandKm2, formula: `${km(r.baselineCroplandKm2)} today × ${x(i.croplandDemandFactor)} demand ÷ ${x(i.cropYieldFactor)} yield`, color: SEGMENTS.cropland.color },
    { label: "Pasture", value: r.pastureKm2, formula: `${km(r.baselinePastureKm2)} today × ${x(i.pastureDemandFactor)} demand ÷ ${x(i.pastureProductivityFactor)} productivity`, color: SEGMENTS.pasture.color },
    { label: "Forest", value: r.forestTargetKm2, formula: `${km(r.baselineForestKm2)} today × ${x(i.forestTargetFactor)}`, color: SEGMENTS.forest.color },
    { label: "Forest inside cities", value: -r.overlapKm2, formula: `${fmtPct(i.urbanForestShare * 100, 0)} of city land, so it isn't counted twice`, negative: true },
  ];
  return (
    <Card title="How the total adds up" subtitle="Every line is arithmetic on the assumptions. Hover a value for its share of the total.">
      <table className="w-full text-sm">
        <caption className="sr-only">Land use breakdown with formulas</caption>
        <thead className="sr-only">
          <tr>
            <th>Item</th>
            <th>Formula</th>
            <th>Area</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-line last:border-0">
              <th scope="row" className={cx("py-2.5 pr-3 text-left align-top font-normal md:w-[42%]", row.indent && "pl-5")}>
                <span className={cx("flex flex-wrap items-center gap-x-2 gap-y-1", row.indent ? "text-fg-2" : "font-medium text-fg")}>
                  {row.color && <Swatch color={row.color} />}
                  {row.label}
                  {row.tag && <span className="whitespace-nowrap rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-fg-2 ring-1 ring-line">{row.tag}</span>}
                </span>
                <span className="mt-0.5 block text-xs text-fg-3 md:hidden">{row.formula}</span>
              </th>
              <td className="hidden py-2.5 pr-3 align-top text-xs leading-5 text-fg-3 md:table-cell">{row.formula}</td>
              <td className={cx("tnum py-2.5 text-right align-top whitespace-nowrap", row.indent ? "text-fg-2" : "font-medium text-fg")} title={row.indent ? undefined : `${fmtPct((100 * Math.abs(row.value)) / r.totalAllocatedKm2)} of the total`}>
                {row.negative ? `−${km(-row.value)}` : km(row.value)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-line-strong">
            <th scope="row" className="pt-3 text-left font-semibold text-fg">
              Total
            </th>
            <td className="hidden pt-3 text-xs text-fg-3 md:table-cell">city + cropland + pasture + forest − overlap</td>
            <td className="tnum pt-3 text-right font-semibold whitespace-nowrap text-fg">{km(r.totalAllocatedKm2)}</td>
          </tr>
        </tfoot>
      </table>
    </Card>
  );
}

/* ---------- Levers: one-at-a-time ranges ---------- */

function Levers({ r, sens, onFocusControl }: { r: ScenarioResult; sens: Sensitivity[]; onFocusControl: (k: NumericKey) => void }) {
  const [all, setAll] = useState(false);
  const [tipRef, tipOn, tipNode] = useTip();
  const rows = all ? sens : sens.slice(0, 6);
  const [lo, hi] = useMemo(() => {
    const v = sens.flatMap((s) => [s.lowTotal, s.highTotal]).concat(r.totalAllocatedKm2);
    const min = Math.min(...v);
    const max = Math.max(...v);
    const pad = (max - min) * 0.04 || 1;
    return [min - pad, max + pad];
  }, [sens, r.totalAllocatedKm2]);
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const pctOfEarth = (v: number) => fmtPct((100 * v) / r.earthLandKm2);
  const ticks = niceTicks((100 * lo) / r.earthLandKm2, (100 * hi) / r.earthLandKm2);

  return (
    <Card
      title="Which assumptions matter most"
      subtitle="Each bar is the range of the total as one assumption moves end to end, all else fixed. Click one to adjust it."
    >
      <div ref={tipRef} className="relative">
        <div className="relative ml-[40%] h-5 text-[10px] text-fg-3" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="tnum absolute -translate-x-1/2" style={{ left: pos((t / 100) * r.earthLandKm2) }}>
              {t}%
            </span>
          ))}
        </div>
        <div className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[40%] right-0">
            <div className="absolute inset-y-0 w-px bg-fg" style={{ left: pos(r.totalAllocatedKm2) }} />
          </div>
          <ul>
            {rows.map((s) => {
              const c = CONTROL_BY_KEY[s.key];
              const a = Math.min(s.lowTotal, s.highTotal);
              const b = Math.max(s.lowTotal, s.highTotal);
              const lowV = fmtInput(s.lowValue, c.unit, c.displayDivisor, c.displayUnit);
              const highV = fmtInput(s.highValue, c.unit, c.displayDivisor, c.displayUnit);
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => onFocusControl(s.key)}
                    aria-label={`${c.label}: ${pctOfEarth(s.lowTotal)} at ${lowV}, ${pctOfEarth(s.highTotal)} at ${highV}. Adjust.`}
                    className="group flex w-full items-center rounded-md py-1.5 text-left hover:bg-surface-2"
                    {...tipOn(
                      <span className="block min-w-[190px] space-y-1">
                        <span className="block font-medium text-fg">{c.label}</span>
                        <TipRow label={`At ${lowV}`} value={pctOfEarth(s.lowTotal)} />
                        <TipRow label={`At ${highV}`} value={pctOfEarth(s.highTotal)} />
                        <TipRow label="Swing" value={km(s.swingKm2)} />
                      </span>,
                    )}
                  >
                    <span className="w-[40%] truncate pr-3 pl-1 text-[13px] text-fg-2 group-hover:text-fg">{c.label}</span>
                    <span className="relative h-3 flex-1">
                      <span aria-hidden className="absolute inset-y-0 rounded-[4px] bg-residential/80" style={{ left: pos(a), width: `max(2px, calc(${pos(b)} - ${pos(a)}))` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {tipNode}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-fg-3">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-3 w-px bg-fg" /> current total, {pctOfEarth(r.totalAllocatedKm2)}
        </span>
        {sens.length > 6 && (
          <button type="button" onClick={() => setAll((v) => !v)} className="font-medium text-fg-2 hover:text-fg">
            {all ? "Show top 6" : `Show all ${sens.length}`}
          </button>
        )}
      </div>
    </Card>
  );
}

function niceTicks(a: number, b: number): number[] {
  const span = b - a;
  const step = span > 60 ? 20 : span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1;
  const out: number[] = [];
  for (let t = Math.ceil(a / step) * step; t <= b; t += step) out.push(Math.round(t));
  return out;
}

