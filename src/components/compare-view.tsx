"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { PRESETS, presetInputs } from "@/data/presets";
import { compareScenarios, computeScenario, landSegments, type ScenarioResult } from "@/lib/model";
import { CONTROL_BY_KEY, type ScenarioInputs } from "@/lib/schema";
import type { SavedScenario } from "@/lib/saved";
import { fmtInput, fmtKm2, fmtPct, fmtShort, sig } from "@/lib/format";
import { Card, SEGMENTS, Swatch, TipRow, cx, useTip } from "./ui";

interface Entry {
  id: string;
  name: string;
  inputs: ScenarioInputs;
  kind: "current" | "preset" | "saved";
}

const MAX = 4;

const sameInputs = (x: ScenarioInputs, y: ScenarioInputs) => (Object.keys(x) as (keyof ScenarioInputs)[]).every((k) => x[k] === y[k]);

export function CompareView({
  current,
  saved,
  onLoad,
  onDelete,
}: {
  current: ScenarioInputs;
  saved: SavedScenario[];
  onLoad: (i: ScenarioInputs) => void;
  onDelete: (id: string) => void;
}) {
  const pool: Entry[] = useMemo(
    () => [
      { id: "current", name: "Current", inputs: current, kind: "current" },
      ...saved.map((s) => ({ id: s.id, name: s.name, inputs: s.inputs, kind: "saved" as const })),
      ...PRESETS.map((p) => ({ id: p.id, name: p.name, inputs: presetInputs(p, current.bundle), kind: "preset" as const })),
    ],
    [current, saved],
  );
  const [picked, setPicked] = useState<string[]>(["family-tower", "current", "lower-pasture", "private-studio"]);
  const chosen = picked.map((id) => pool.find((e) => e.id === id)).filter((e): e is Entry => !!e);
  const results = chosen.map((e) => ({ e, r: computeScenario(e.inputs) }));

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id]));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <Card title="Scenarios" subtitle={`Pick up to ${MAX} to compare.`} className="self-start" bodyClassName="px-2 pb-3">
        <ul className="space-y-0.5">
          {pool.map((e) => {
            const on = picked.includes(e.id);
            const pct = computeScenario(e.inputs).utilizationPct;
            return (
              <li key={e.id} className="group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2">
                <input
                  id={`pick-${e.id}`}
                  type="checkbox"
                  checked={on}
                  disabled={!on && picked.length >= MAX}
                  onChange={() => toggle(e.id)}
                  className="h-3.5 w-3.5 accent-[var(--text)]"
                />
                <label htmlFor={`pick-${e.id}`} className="min-w-0 flex-1 truncate text-[13px] text-fg-2">
                  {e.name}
                  {e.kind === "saved" && <span className="ml-1.5 text-[10px] text-fg-3">saved</span>}
                </label>
                {e.kind !== "current" && (
                  <button type="button" onClick={() => onLoad(e.inputs)} className="hidden text-[11px] font-medium text-fg-2 hover:text-fg group-hover:inline focus:inline">
                    Load
                  </button>
                )}
                {e.kind === "saved" && (
                  <button type="button" onClick={() => onDelete(e.id)} aria-label={`Delete ${e.name}`} className="hidden text-fg-3 hover:text-warn group-hover:inline focus:inline">
                    <Trash2 size={12} aria-hidden />
                  </button>
                )}
                <span className="tnum text-xs text-fg-3">{fmtPct(pct, 0)}</span>
              </li>
            );
          })}
        </ul>
        {saved.length === 0 && <p className="px-2 pt-2 text-[11px] leading-relaxed text-fg-3">Save your own scenarios with the bookmark button in the assumptions panel.</p>}
      </Card>

      <div className="grid min-w-0 grid-cols-1 gap-4">
        {results.length === 0 ? (
          <Card>
            <p className="text-sm text-fg-3">Pick at least one scenario.</p>
          </Card>
        ) : (
          <>
            <StackedRows results={results} />
            <SideBySide results={results} />
            {results.length >= 2 ? <WhyDifferent results={results} /> : null}
          </>
        )}
      </div>
    </div>
  );
}

function StackedRows({ results }: { results: { e: Entry; r: ScenarioResult }[] }) {
  const [tipRef, tipOn, tipNode] = useTip();
  const earth = results[0].r.earthLandKm2;
  const scale = Math.max(earth, ...results.map((x) => x.r.totalAllocatedKm2));
  const anyOver = results.some((x) => x.r.exceedsLand);
  return (
    <Card title="Land use by scenario" subtitle="Bars are on one scale: the full width is Earth's land, unless a scenario needs more.">
      <div ref={tipRef} className="relative space-y-3">
        {results.map(({ e, r }) => (
          <div key={e.id}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate text-fg-2">{e.name}</span>
              <span className={cx("tnum font-medium", r.exceedsLand ? "text-warn" : "text-fg")}>{fmtPct(r.utilizationPct)}</span>
            </div>
            <div className="relative">
              <div className="flex h-4 gap-[2px] overflow-hidden rounded bg-track" role="img" aria-label={`${e.name}: ${fmtPct(r.utilizationPct)} of Earth's land`}>
                {landSegments(r).map((s) => (
                  <div
                    key={s.id}
                    className="h-full"
                    style={{ width: `${(100 * s.km2) / scale}%`, minWidth: s.km2 > 0 ? 2 : 0, background: SEGMENTS[s.id].color }}
                    {...tipOn(
                      <span className="block min-w-[160px] space-y-1">
                        <span className="block font-medium text-fg">{e.name}</span>
                        <TipRow color={SEGMENTS[s.id].color} label={SEGMENTS[s.id].label} value={fmtKm2(s.km2)} />
                      </span>,
                    )}
                  />
                ))}
              </div>
              {anyOver && <div aria-hidden className="absolute -top-1 -bottom-1 border-l-2 border-dashed border-warn" style={{ left: `${(100 * earth) / scale}%` }} />}
            </div>
          </div>
        ))}
        {tipNode}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-2" aria-label="Legend">
        {Object.values(SEGMENTS).map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <Swatch color={s.color} /> {s.label}
          </li>
        ))}
        {anyOver && (
          <li className="flex items-center gap-1.5 text-warn">
            <span aria-hidden className="inline-block h-3 border-l-2 border-dashed border-warn" /> Earth&apos;s land
          </li>
        )}
      </ul>
    </Card>
  );
}

const ROWS: { label: string; get: (r: ScenarioResult) => number; fmt: (n: number) => string }[] = [
  { label: "Share of Earth's land", get: (r) => r.utilizationPct, fmt: (n) => fmtPct(n) },
  { label: "Total land", get: (r) => r.totalAllocatedKm2, fmt: (n) => fmtKm2(n) },
  { label: "Homes", get: (r) => r.homeCount, fmt: (n) => fmtShort(n) },
  { label: "Towers", get: (r) => r.towerCount, fmt: (n) => fmtShort(n) },
  { label: "Tower footprint", get: (r) => r.residentialBuildingFootprintKm2, fmt: (n) => fmtKm2(n) },
  { label: "City land", get: (r) => r.urbanAreaKm2, fmt: (n) => fmtKm2(n) },
  { label: "Cropland", get: (r) => r.croplandKm2, fmt: (n) => fmtKm2(n) },
  { label: "Pasture", get: (r) => r.pastureKm2, fmt: (n) => fmtKm2(n) },
  { label: "Forest", get: (r) => r.forestTargetKm2, fmt: (n) => fmtKm2(n) },
  { label: "Unallocated", get: (r) => r.remainingKm2, fmt: (n) => (n < 0 ? `−${fmtKm2(-n)}` : fmtKm2(n)) },
];

function SideBySide({ results }: { results: { e: Entry; r: ScenarioResult }[] }) {
  return (
    <Card title="Side by side" subtitle={`Values that match ${results[0].e.name} are greyed out.`} bodyClassName="px-0 pb-2">
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[520px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-xs text-fg-3">
              <th scope="col" className="px-5 py-2 font-medium">
                <span className="sr-only">Metric</span>
              </th>
              {results.map(({ e }) => (
                <th key={e.id} scope="col" className="px-3 py-2 text-right font-medium text-fg-2 last:pr-5">
                  {e.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-0">
                <th scope="row" className="px-5 py-2 text-left font-normal text-fg-2">
                  {row.label}
                </th>
                {results.map(({ e, r }, i) => {
                  const same = i > 0 && row.fmt(row.get(r)) === row.fmt(row.get(results[0].r));
                  return (
                    <td key={e.id} className={cx("tnum px-3 py-2 text-right last:pr-5", same ? "text-fg-3" : "text-fg", i > 0 && !same && "font-medium")}>
                      {row.fmt(row.get(r))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function WhyDifferent({ results }: { results: { e: Entry; r: ScenarioResult }[] }) {
  const [aId, setA] = useState(results[0].e.id);
  const [bId, setB] = useState(() => (results.slice(1).find((x) => !sameInputs(x.e.inputs, results[0].e.inputs)) ?? results[1]).e.id);
  const [tipRef, tipOn, tipNode] = useTip();
  const a = results.find((x) => x.e.id === aId) ?? results[0];
  const b = results.find((x) => x.e.id === bId && x.e.id !== a.e.id) ?? results.find((x) => x.e.id !== a.e.id) ?? results[1];
  const cmp = useMemo(() => compareScenarios(a.e.inputs, b.e.inputs), [a.e.inputs, b.e.inputs]);
  const earth = a.r.earthLandKm2;
  const toPts = (km2: number) => (100 * km2) / earth;

  type Step = { label: string; detail?: string; delta: number };
  const steps: Step[] = cmp.attributions.map((x) => {
    if (x.key === "bundle") return { label: "Land data", detail: `${x.from} → ${x.to}`, delta: x.deltaKm2 };
    const c = CONTROL_BY_KEY[x.key];
    const f = (v: number | string) => fmtInput(Number(v), c.unit, c.displayDivisor, c.displayUnit);
    return { label: c.label, detail: `${f(x.from)} → ${f(x.to)}`, delta: x.deltaKm2 };
  });
  if (Math.abs(cmp.interactionKm2) > 1) steps.push({ label: "Combined effect", detail: "changes that only matter together", delta: cmp.interactionKm2 });

  const bars = steps.reduce<(Step & { start: number; end: number })[]>((acc, s) => {
    const start = acc.length ? acc[acc.length - 1].end : a.r.totalAllocatedKm2;
    return [...acc, { ...s, start, end: start + s.delta }];
  }, []);
  const all = [a.r.totalAllocatedKm2, b.r.totalAllocatedKm2, ...bars.flatMap((x) => [x.start, x.end])];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pad = (max - min) * 0.08 || earth * 0.01;
  const lo = min - pad;
  const hi = max + pad;
  const pos = (v: number) => ((v - lo) / (hi - lo)) * 100;

  return (
    <Card
      title="Why two scenarios differ"
      subtitle="Each assumption that differs is switched on by itself, so you can see what it adds or removes. Unchanged ones are left out."
      action={
        <div className="flex w-full items-center gap-1.5 text-xs sm:w-auto">
          <PickOne value={a.e.id} results={results} onChange={setA} label="From" />
          <span className="text-fg-3">→</span>
          <PickOne value={b.e.id} results={results.filter((x) => x.e.id !== a.e.id)} onChange={setB} label="To" />
        </div>
      }
    >
      {steps.length === 0 ? (
        <p className="text-sm text-fg-3">These two scenarios have identical assumptions.</p>
      ) : (
        <div ref={tipRef} className="relative">
          <Row label={a.e.name} strong value={fmtPct(a.r.utilizationPct)}>
            <span aria-hidden className="absolute inset-y-0 w-[2px] bg-fg" style={{ left: `${pos(a.r.totalAllocatedKm2)}%` }} />
          </Row>
          {bars.map((s) => {
            const left = pos(Math.min(s.start, s.end));
            const width = Math.abs(pos(s.end) - pos(s.start));
            const up = s.delta > 0;
            const pts = `${up ? "+" : s.delta < 0 ? "−" : ""}${sig(Math.abs(toPts(s.delta)), 2)} pts`;
            return (
              <Row key={s.label} label={s.label} detail={s.detail} value={Math.abs(s.delta) < 1 ? "no effect" : pts} muted={Math.abs(s.delta) < 1}>
                <span
                  aria-hidden
                  className="absolute inset-y-[5px] rounded-[3px]"
                  style={{ left: `${left}%`, width: `max(2px, ${width}%)`, background: up ? "var(--c-crop)" : "var(--c-residential)" }}
                  {...tipOn(
                    <span className="block min-w-[180px] space-y-1">
                      <span className="block font-medium text-fg">{s.label}</span>
                      {s.detail && <span className="block">{s.detail}</span>}
                      <TipRow label="Effect" value={`${up ? "+" : s.delta < 0 ? "−" : ""}${fmtKm2(Math.abs(s.delta))}`} />
                    </span>,
                  )}
                />
              </Row>
            );
          })}
          <Row label={b.e.name} strong value={fmtPct(b.r.utilizationPct)}>
            <span aria-hidden className="absolute inset-y-0 w-[2px] bg-fg" style={{ left: `${pos(b.r.totalAllocatedKm2)}%` }} />
          </Row>
          {tipNode}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-fg-3">
            <span className="flex items-center gap-1.5">
              <Swatch color="var(--c-crop)" /> needs more land
            </span>
            <span className="flex items-center gap-1.5">
              <Swatch color="var(--c-residential)" /> needs less land
            </span>
            <span>pts = percentage points of Earth&apos;s land</span>
          </div>
        </div>
      )}
    </Card>
  );
}

function Row({ label, detail, value, strong, muted, children }: { label: string; detail?: string; value: string; strong?: boolean; muted?: boolean; children: React.ReactNode }) {
  return (
    <div className={cx("flex items-center gap-3 border-b border-line py-2 last:border-0", strong && "bg-surface-2/60")}>
      <div className="w-[34%] min-w-0 pl-1">
        <p className={cx("truncate text-[13px]", strong ? "font-medium text-fg" : "text-fg-2")}>{label}</p>
        {detail && <p className="tnum truncate text-[11px] text-fg-3">{detail}</p>}
      </div>
      <div className="relative h-6 flex-1">{children}</div>
      <span className={cx("tnum w-20 shrink-0 pr-1 text-right text-[13px]", strong ? "font-semibold text-fg" : muted ? "text-fg-3" : "text-fg-2")}>{value}</span>
    </div>
  );
}

function PickOne({ value, results, onChange, label }: { value: string; results: { e: Entry }[]; onChange: (id: string) => void; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-7 min-w-0 flex-1 rounded-md sm:max-w-[9rem] sm:flex-none border border-line bg-surface px-1.5 text-xs text-fg">
      {results.map(({ e }) => (
        <option key={e.id} value={e.id}>
          {e.name}
        </option>
      ))}
    </select>
  );
}
