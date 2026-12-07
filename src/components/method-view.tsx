import { ExternalLink } from "lucide-react";
import { ASSUMPTIONS, BUNDLES, EARTH_LAND, type BundleId, type Datum } from "@/data/baselines";
import { computeScenario } from "@/lib/model";
import { DEFAULT_INPUTS } from "@/lib/schema";
import { fmtInt, fmtKm2 } from "@/lib/format";
import { Card } from "./ui";

const FOOTPRINT = fmtKm2(computeScenario(DEFAULT_INPUTS).residentialBuildingFootprintKm2);

const STEPS = [
  {
    title: "Start with the question people actually ask",
    body: `Could everyone on Earth fit in one city? On housing alone, yes: 20-floor towers for 8.3 billion people cover ${FOOTPRINT}. That answer is true and misleading, because homes are a tiny share of the land a population uses.`,
  },
  {
    title: "Split land by what it's for",
    body: "Homes, the rest of the city, cropland, pasture and forest. Each one gets its own line, and the total is measured against Earth's land area.",
  },
  {
    title: "Keep every number traceable",
    body: "Housing is plain geometry from your inputs. Everything else is a multiplier on a dated FAO figure. Nothing on screen is typed in by hand; even the takeaways are generated from the model.",
  },
  {
    title: "Find out which assumptions matter",
    body: "Move each assumption across its full range, one at a time, and rank them by how far the total moves. Then compare scenarios, and split the difference into the part each change explains.",
  },
];

const DECISIONS = [
  ["City size is a floor, not a sum", "A city is at least as big as its housing and at least as big as its per-person allowance. Taking the larger of the two avoids counting homes twice."],
  ["Forest inside cities counts once", "Tree cover inside city land is subtracted from the forest total, so it isn't counted twice."],
  ["Overshoot is shown, not hidden", "If a scenario needs more land than Earth has, the bar runs past the line and says by how much."],
  ["Data years are labelled", "The latest FAO figures come from different years. You can switch to a single-year 2023 set in the assumptions panel."],
];

const FORMULAS = [
  ["Homes", "population ÷ people per home"],
  ["Towers", "homes ÷ (floors × homes per floor), rounded up"],
  ["Tower footprint", "homes × home size × shared space ÷ floors"],
  ["Homes and grounds", "tower footprint × site multiplier"],
  ["City land", "max(homes and grounds, population × city land per person)"],
  ["Cropland", "today's cropland × crop demand ÷ crop yield"],
  ["Pasture", "today's pasture × grazing demand ÷ pasture productivity"],
  ["Forest", "today's forest × forest to protect"],
  ["Overlap", "min(city land × tree cover share, forest)"],
  ["Total", "city + cropland + pasture + forest − overlap"],
];

const LIMITS = [
  "It's a what-if model. None of the multipliers are forecasts of diets, yields or policy.",
  "Land is treated as interchangeable. Soil, climate, water and terrain aren't modelled.",
  "Earth's land area includes Antarctica and inland water. It's a reference denominator, not usable land.",
  "Trade, energy land (like solar and mining) and wild land for biodiversity aren't separate lines.",
];

const KIND = { observation: "Observed", assumption: "Assumed", derived: "Derived" } as const;

export function MethodView({ bundle }: { bundle: BundleId }) {
  const b = BUNDLES[bundle];
  const data: Datum[] = [b.agricultureKm2, b.croplandKm2, b.pastureKm2, b.forestKm2, EARTH_LAND, ASSUMPTIONS[0]];
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <Card title="Approach">
          <ol className="space-y-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-fg-2 ring-1 ring-line">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium text-fg">{s.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-fg-2">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Modelling decisions">
          <dl className="grid gap-4 sm:grid-cols-2">
            {DECISIONS.map(([t, d]) => (
              <div key={t}>
                <dt className="text-sm font-medium text-fg">{t}</dt>
                <dd className="mt-0.5 text-[13px] leading-relaxed text-fg-2">{d}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="What it leaves out">
          <ul className="space-y-2">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-2.5 text-[13px] leading-relaxed text-fg-2">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-3" />
                {l}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <Card title="Formulas" bodyClassName="px-0 pb-2">
          <table className="w-full text-[13px]">
            <tbody>
              {FORMULAS.map(([k, f]) => (
                <tr key={k} className="border-b border-line last:border-0">
                  <th scope="row" className="w-36 px-5 py-2 text-left align-top font-medium text-fg">
                    {k}
                  </th>
                  <td className="py-2 pr-5 font-mono text-xs leading-5 text-fg-2">{f}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Data" subtitle={b.label} bodyClassName="px-0 pb-2">
          <ul>
            {data.map((d) => (
              <li key={d.key} className="border-b border-line px-5 py-3 last:border-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[13px] font-medium text-fg">{d.label}</p>
                  <p className="tnum shrink-0 text-[13px] text-fg">
                    {fmtInt(d.value)} {d.unit}
                  </p>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-fg-3">
                  <span className="font-medium text-fg-2">{KIND[d.kind]}</span>
                  {d.year ? `, ${d.year}` : ""}. {d.note}
                </p>
                {d.source && (
                  <a href={d.source.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-fg-2 underline-offset-2 hover:text-fg hover:underline">
                    {d.source.publisher} <ExternalLink size={11} aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
