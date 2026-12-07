"use client";

import { useState } from "react";
import { BookmarkPlus, RotateCcw } from "lucide-react";
import { BUNDLES, type BundleId } from "@/data/baselines";
import { PRESETS } from "@/data/presets";
import { CONTROL_BY_KEY, type ControlSpec, type NumericKey, type ScenarioInputs } from "@/lib/schema";
import { fmtInput } from "@/lib/format";
import type { SavedScenario } from "@/lib/saved";
import { Segmented, btn, cx } from "./ui";

export const GROUPS: { id: string; label: string; keys: NumericKey[] }[] = [
  { id: "people", label: "People", keys: ["population", "peoplePerHome"] },
  { id: "buildings", label: "Buildings", keys: ["floors", "unitsPerFloor", "homeAreaM2", "commonSpaceMultiplier", "siteMultiplier"] },
  { id: "city", label: "City", keys: ["urbanM2PerPerson"] },
  { id: "food", label: "Food", keys: ["croplandDemandFactor", "cropYieldFactor", "pastureDemandFactor", "pastureProductivityFactor"] },
  { id: "forest", label: "Forest", keys: ["forestTargetFactor", "urbanForestShare"] },
];

/** How a control is shown in its number field: population in billions, shares as percent. */
function toField(c: ControlSpec, v: number) {
  if (c.displayDivisor) return Number((v / c.displayDivisor).toPrecision(4));
  if (c.unit === "share") return Math.round(v * 100);
  return v;
}
function fromField(c: ControlSpec, v: number) {
  if (c.displayDivisor) return v * c.displayDivisor;
  if (c.unit === "share") return v / 100;
  return v;
}
function fieldUnit(c: ControlSpec) {
  if (c.displayDivisor) return "bn";
  if (c.unit === "share") return "%";
  if (c.unit === "×") return "×";
  if (c.unit === "m²") return "m²";
  return "";
}

export function AssumptionsPanel({
  inputs,
  baseline,
  scenarioId,
  saved,
  flashKey,
  onChange,
  onBundle,
  onPick,
  onReset,
  onSave,
  idPrefix,
}: {
  idPrefix: string;
  inputs: ScenarioInputs;
  baseline: ScenarioInputs;
  scenarioId: string;
  saved: SavedScenario[];
  flashKey: { key: NumericKey; n: number } | null;
  onChange: (key: NumericKey, value: number) => void;
  onBundle: (b: BundleId) => void;
  onPick: (id: string) => void;
  onReset: () => void;
  onSave: (name: string) => void;
}) {
  const [naming, setNaming] = useState(false);
  const changed = GROUPS.flatMap((g) => g.keys).filter((k) => inputs[k] !== baseline[k]).length;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-4 py-4">
        <label htmlFor={`${idPrefix}-scenario`} className="text-xs font-medium text-fg-3">
          Scenario
        </label>
        <div className="mt-1.5 flex gap-2">
          <select
            id={`${idPrefix}-scenario`}
            value={scenarioId}
            onChange={(e) => onPick(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-sm text-fg"
          >
            {scenarioId === "custom" && <option value="custom">Custom ({changed} {changed === 1 ? "change" : "changes"})</option>}
            <optgroup label="Starting points">
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
            {saved.length > 0 && (
              <optgroup label="Saved in this browser">
                {saved.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <button type="button" onClick={() => setNaming((v) => !v)} className={cx(btn.base, btn.ghost, "px-2")} aria-expanded={naming} title="Save this scenario">
            <BookmarkPlus size={14} aria-hidden />
            <span className="sr-only">Save this scenario</span>
          </button>
        </div>
        {naming && (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
              if (!name) return;
              onSave(name);
              setNaming(false);
            }}
          >
            <input
              name="name"
              autoFocus
              maxLength={60}
              placeholder="Name this scenario"
              aria-label="Scenario name"
              className="h-8 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2 text-sm"
            />
            <button type="submit" className={cx(btn.base, btn.primary)}>
              Save
            </button>
          </form>
        )}
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-fg-3">
            {changed === 0 ? "Matches the baseline" : `${changed} of 14 changed from baseline`}
          </span>
          <button type="button" onClick={onReset} disabled={changed === 0 && inputs.bundle === baseline.bundle} className="inline-flex items-center gap-1 font-medium text-fg-2 hover:text-fg disabled:opacity-40">
            <RotateCcw size={12} aria-hidden /> Reset
          </button>
        </div>
      </div>

      <div className="scroll-thin flex-1 overflow-y-auto px-4 pb-6">
        {GROUPS.map((g) => (
          <fieldset key={g.id} className="border-b border-line py-3 last:border-0">
            <legend className="sr-only">{g.label}</legend>
            <p aria-hidden className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-3">
              {g.label}
            </p>
            {g.keys.map((k) => (
              <Control
                key={k}
                spec={CONTROL_BY_KEY[k]}
                value={inputs[k]}
                baseline={baseline[k]}
                idPrefix={idPrefix}
                flash={flashKey?.key === k ? flashKey.n : 0}
                onChange={(v) => onChange(k, v)}
              />
            ))}
          </fieldset>
        ))}
        <div className="pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-fg-3">Land data</p>
          <Segmented<BundleId>
            label="Land data"
            value={inputs.bundle}
            onChange={onBundle}
            options={[
              { value: "latest", label: "Latest (2023–25)" },
              { value: "fao2023", label: "FAO 2023 only" },
            ]}
          />
          <p className="mt-2 text-[11px] leading-relaxed text-fg-3">{BUNDLES[inputs.bundle].mixedVintage ? "Newest figures, from different years." : "All four land figures from one year."}</p>
        </div>
      </div>
    </div>
  );
}

function Control({ spec, value, baseline, flash, onChange, idPrefix }: { idPrefix: string; spec: ControlSpec; value: number; baseline: number; flash: number; onChange: (v: number) => void }) {
  const changed = value !== baseline;
  const pct = ((value - spec.min) / (spec.max - spec.min)) * 100;
  const basePct = ((baseline - spec.min) / (spec.max - spec.min)) * 100;
  const sliderId = `${idPrefix}-ctl-${spec.key}`;
  const helpId = `${sliderId}-help`;
  const shown = toField(spec, value);

  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) return;
    const v = fromField(spec, n);
    const clamped = Math.min(spec.max, Math.max(spec.min, spec.integer ? Math.round(v) : v));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <div key={flash || undefined} className={cx("group -mx-2 rounded-lg px-2 py-1.5 focus-within:bg-surface-2", flash > 0 && "flash")} data-control={spec.key}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={sliderId} className="flex min-w-0 items-center gap-1.5 text-[13px] text-fg-2">
          <span className="truncate">{spec.label}</span>
          {changed && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-residential" title="Changed from baseline" aria-label="changed" />}
        </label>
        <span className="flex shrink-0 items-center gap-1">
          <input
            key={shown}
            type="number"
            inputMode="decimal"
            defaultValue={shown}
            aria-label={`${spec.label} value`}
            step={spec.displayDivisor ? spec.step / spec.displayDivisor : spec.unit === "share" ? 1 : spec.step}
            onBlur={(e) => commit(e.currentTarget.value)}
            onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget.value)}
            className="tnum h-6 w-14 rounded-md border border-transparent bg-transparent px-1 text-right text-[13px] font-medium text-fg hover:border-line focus:border-line-strong focus:bg-surface"
          />
          <span className="w-5 text-[11px] text-fg-3">{fieldUnit(spec)}</span>
        </span>
      </div>
      <div className="relative">
        <input
          id={sliderId}
          type="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={value}
          aria-describedby={helpId}
          aria-valuetext={fmtInput(value, spec.unit, spec.displayDivisor, spec.displayUnit)}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ ["--fill" as string]: `${pct}%` }}
        />
        {changed && (
          <span
            aria-hidden
            title="Baseline"
            className="pointer-events-none absolute top-1/2 h-2.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded bg-fg-3"
            style={{ left: `calc(8px + (100% - 16px) * ${basePct / 100})` }}
          />
        )}
      </div>
      <p id={helpId} className="hidden pb-1 text-[11px] leading-relaxed text-fg-3 group-focus-within:block">
        {spec.help}
        {changed && (
          <>
            {" "}
            <button type="button" onClick={() => onChange(baseline)} className="font-medium text-fg-2 underline underline-offset-2 hover:text-fg">
              Back to {fmtInput(baseline, spec.unit, spec.displayDivisor, spec.displayUnit)}
            </button>
          </>
        )}
      </p>
    </div>
  );
}
