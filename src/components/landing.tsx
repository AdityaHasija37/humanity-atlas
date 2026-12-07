import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CodeXml } from "lucide-react";
import { nearestComparator } from "@/data/comparators";
import { presetById, presetInputs } from "@/data/presets";
import { computeScenario, landSegments, sensitivity, type ScenarioResult } from "@/lib/model";
import { CONTROL_BY_KEY, DEFAULT_INPUTS } from "@/lib/schema";
import { fmtKm2, fmtPct, sig } from "@/lib/format";
import { ThemeToggle } from "./theme";
import { SEGMENTS, btn, cx } from "./tokens";
import { Swatch } from "./ui";

const GITHUB = "https://github.com/AdityaHasija37/humanity-atlas";
const PORTFOLIO = "https://adityahasija.vercel.app";

// Every number on this page comes from the same tested model the dashboard uses.
const base = computeScenario(DEFAULT_INPUTS);
const foodAndForest = base.croplandKm2 + base.pastureKm2 + base.forestOutsideUrbanKm2;
const topLever = sensitivity(DEFAULT_INPUTS)[0];

/** Share as a percentage, without rounding small areas down to a misleading 0.0%. */
const share = (km2: number, of: number) => ((100 * km2) / of < 0.05 ? "<0.1%" : fmtPct((100 * km2) / of));

const QUESTIONS: { id: string; q: string }[] = [
  { id: "private-studio", q: "What if everyone lived alone?" },
  { id: "vertical-megacity", q: "Would denser cities save land?" },
  { id: "garden-city", q: "What do spacious cities cost?" },
  { id: "lower-pasture", q: "What if we needed half the grazing land?" },
  { id: "forest-recovery", q: "What would restoring forest take?" },
];

// Where the numbered callouts sit on the dashboard screenshot, as % of the image.
const PINS = [
  { n: 1, x: 12, y: 18.6, title: "Assumptions", body: "Fourteen inputs in five groups. Drag a slider or type a value. A dot marks anything you've changed from the baseline." },
  { n: 2, x: 22.5, y: 15.2, title: "The answer", body: "The share of Earth's land the scenario needs, how it compares with the baseline, and a few lines on what's driving it." },
  { n: 3, x: 22.5, y: 60.9, title: "How it adds up", body: "Each land use on its own line, next to the formula that produced it." },
  { n: 4, x: 63.6, y: 60.9, title: "What matters most", body: "Every assumption moved end to end and ranked by how far it shifts the total. Click one to adjust it." },
];

export function Landing() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Hero />
        <ShortAnswer />
        <Inside />
        <Questions />
        <Built />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Humanity Atlas home">
          <Mark />
          <span className="text-sm font-semibold text-fg">Humanity Atlas</span>
        </Link>
        <nav aria-label="Page" className="ml-6 hidden items-center gap-1 text-sm md:flex">
          <a href="#answer" className="rounded-md px-3 py-1.5 text-fg-3 hover:text-fg">
            The answer
          </a>
          <a href="#inside" className="rounded-md px-3 py-1.5 text-fg-3 hover:text-fg">
            The dashboard
          </a>
          <Link href="/dashboard?v=1&t=method" className="rounded-md px-3 py-1.5 text-fg-3 hover:text-fg">
            Method
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="Source on GitHub" title="Source on GitHub" className="hidden h-8 w-8 items-center justify-center rounded-lg text-fg-2 hover:bg-surface-2 hover:text-fg sm:inline-flex">
            <CodeXml size={16} aria-hidden />
          </a>
          <Link href="/dashboard" className={cx(btn.base, btn.primary)}>
            Open dashboard <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <p className="text-sm font-medium text-fg-3">A land-use scenario planner</p>
          <h1 className="mt-3 text-4xl leading-[1.1] font-semibold tracking-tight text-fg sm:text-5xl">How much of Earth&apos;s land does humanity need?</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-fg-2">
            Humanity Atlas works it out from the ground up. Choose how 8.3 billion people are housed, how they&apos;re fed and how much forest is kept, and it adds up the land each choice takes, using FAO data.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="inline-flex h-11 items-center gap-2 rounded-lg bg-fg px-5 text-sm font-medium text-surface hover:opacity-90">
              Open the dashboard <ArrowRight size={16} aria-hidden />
            </Link>
            <a href="#answer" className="inline-flex h-11 items-center rounded-lg border border-line-strong bg-surface px-5 text-sm font-medium text-fg hover:bg-surface-2">
              Read the short answer
            </a>
          </div>
          <p className="mt-5 text-sm text-fg-3">Free to use, nothing to sign up for. Every number traces back to a formula or a source.</p>
        </div>
        <PreviewCard r={base} />
      </div>
    </section>
  );
}

/** A static rendering of the dashboard's headline card, so the hero shows the real output. */
function PreviewCard({ r }: { r: ScenarioResult }) {
  return (
    <figure aria-label="Baseline result" className="rounded-2xl border border-line bg-bg p-3 shadow-card">
      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <p className="text-xs font-medium text-fg-3">Baseline scenario · 8.3 billion people</p>
        <p className="tnum mt-3 text-5xl font-semibold tracking-tight text-fg">{fmtPct(r.utilizationPct)}</p>
        <p className="mt-1 text-sm text-fg-2">of Earth&apos;s land, or {fmtKm2(r.totalAllocatedKm2)} of {fmtKm2(r.earthLandKm2)}</p>
        <div className="mt-5 flex h-6 gap-[2px] overflow-hidden rounded-md bg-track" aria-hidden>
          {landSegments(r).map((s) => (
            <span key={s.id} className="h-full" style={{ width: `${(100 * s.km2) / r.earthLandKm2}%`, minWidth: 2, background: SEGMENTS[s.id].color }} />
          ))}
        </div>
        <dl className="mt-5 grid gap-2.5">
          {landSegments(r).map((s) => (
            <div key={s.id} className="flex items-center gap-2 text-sm">
              <Swatch color={SEGMENTS[s.id].color} />
              <dt className="text-fg-2">{SEGMENTS[s.id].label}</dt>
              <dd className="tnum ml-auto text-fg">{fmtKm2(s.km2)}</dd>
              <dd className="tnum w-14 text-right text-fg-3">{share(s.km2, r.earthLandKm2)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <figcaption className="px-2 pt-2.5 pb-0.5 text-xs text-fg-3">Shares are of Earth&apos;s land area. Change any assumption in the dashboard and these recalculate.</figcaption>
    </figure>
  );
}

function Section({ id, eyebrow, title, intro, children, tone = "bg" }: { id?: string; eyebrow: string; title: string; intro?: React.ReactNode; children: React.ReactNode; tone?: "bg" | "surface" }) {
  return (
    <section id={id} className={cx("scroll-mt-14 border-b border-line", tone === "surface" ? "bg-surface" : "bg-bg")}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <p className="text-sm font-medium text-fg-3">{eyebrow}</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-fg">{title}</h2>
        {intro && <p className="mt-3 max-w-2xl text-base leading-relaxed text-fg-2">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function ShortAnswer() {
  const comp = nearestComparator(base.residentialBuildingFootprintKm2);
  const cityRatio = base.urbanAreaKm2 / base.residentialBuildingFootprintKm2;
  const steps = [
    {
      color: SEGMENTS.residential.color,
      label: "Homes",
      value: fmtKm2(base.residentialBuildingFootprintKm2),
      body: `Put 8.3 billion people in 20-floor towers, ${DEFAULT_INPUTS.peoplePerHome} to a home, and the buildings cover about the area of ${comp.name}.`,
    },
    {
      color: SEGMENTS.urbanOther.color,
      label: "Cities",
      value: fmtKm2(base.urbanAreaKm2),
      body: `A city also needs roads, transit, schools, hospitals, work and parks. At ${DEFAULT_INPUTS.urbanM2PerPerson} m² per person, that's ${Math.round(cityRatio)} times the tower footprint.`,
    },
    {
      color: SEGMENTS.forest.color,
      label: "Food and forest",
      value: fmtKm2(foodAndForest),
      body: `Cropland, pasture and the forest we keep make up ${fmtPct((100 * foodAndForest) / base.totalAllocatedKm2, 0)} of the total. That's where the big choices are.`,
    },
  ];
  return (
    <Section
      id="answer"
      eyebrow="The short answer"
      title="Everyone fits in one city. That's the misleading part."
      intro="Ask whether all of humanity could live in a single city and the usual answer is yes. It's true, but homes are a tiny fraction of the land people actually use."
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <ol className="space-y-7">
          {steps.map((s, i) => (
            <li key={s.label} className="flex gap-4">
              <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-fg-2 ring-1 ring-line">{i + 1}</span>
              <div>
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-fg-2">
                    <Swatch color={s.color} /> {s.label}
                  </span>
                  <span className="tnum text-2xl font-semibold tracking-tight text-fg">{s.value}</span>
                </p>
                <p className="mt-1 leading-relaxed text-fg-2">{s.body}</p>
              </div>
            </li>
          ))}
          <li className="rounded-xl border border-line bg-surface p-4 text-fg-2">
            All together: <span className="font-semibold text-fg">{fmtPct(base.utilizationPct)} of Earth&apos;s land</span>. The single biggest lever is {CONTROL_BY_KEY[topLever.key].label.toLowerCase()}, which can move the total by {fmtKm2(topLever.swingKm2)} on its own.
          </li>
        </ol>
        <NestedSquares />
      </div>
    </Section>
  );
}

/** Earth's land, the baseline total, cities and homes as squares with true relative areas. */
function NestedSquares() {
  const S = 340;
  const edge = (km2: number) => S * Math.sqrt(km2 / base.earthLandKm2);
  const items = [
    { label: "Earth's land", value: fmtKm2(base.earthLandKm2), e: S, fill: "var(--track)", stroke: "var(--border-strong)" },
    { label: "Everything in the baseline", value: fmtKm2(base.totalAllocatedKm2), e: edge(base.totalAllocatedKm2), fill: "color-mix(in srgb, var(--c-forest) 22%, var(--surface))", stroke: "var(--c-forest)" },
    { label: "Cities", value: fmtKm2(base.urbanAreaKm2), e: edge(base.urbanAreaKm2), fill: "var(--c-urban)", stroke: "var(--c-urban)" },
    { label: "Homes", value: fmtKm2(base.residentialBuildingFootprintKm2), e: edge(base.residentialBuildingFootprintKm2), fill: "var(--c-residential)", stroke: "var(--c-residential)" },
  ];
  const pad = 8;
  const W = S + pad * 2 + 150;
  const H = S + pad * 2;
  const y0 = pad + S;
  return (
    <figure className="rounded-2xl border border-line bg-surface p-5">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Squares to scale: Earth's land ${items[0].value}, the baseline ${items[1].value}, cities ${items[2].value}, homes ${items[3].value}.`}>
        {items.map((it) => (
          <rect key={it.label} x={pad} y={y0 - Math.max(it.e, 2.5)} width={Math.max(it.e, 2.5)} height={Math.max(it.e, 2.5)} fill={it.fill} stroke={it.stroke} strokeWidth={1} rx={it.e > 20 ? 3 : 0.5} />
        ))}
        {items.map((it, i) => {
          const ly = i === 0 ? pad + 14 : i === 1 ? y0 - items[1].e + 14 : i === 2 ? y0 - 70 : y0 - 22;
          const tx = pad + S + 14;
          const ax = pad + Math.max(it.e, 2.5);
          const ay = i === 0 ? pad + 10 : y0 - Math.max(it.e, 2.5) + (i === 1 ? 10 : 1);
          return (
            <g key={it.label}>
              {i > 0 && <polyline points={`${ax + 2},${ay} ${tx - 6},${ly - 4}`} fill="none" stroke="var(--text-3)" strokeWidth={0.75} />}
              <text x={tx} y={ly} fontSize={12} fontWeight={600} fill="var(--text)">
                {it.value}
              </text>
              <text x={tx} y={ly + 15} fontSize={11} fill="var(--text-3)">
                {it.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-xs text-fg-3">Squares are drawn to scale by area. Homes are the dot in the corner.</figcaption>
    </figure>
  );
}

function Inside() {
  return (
    <Section
      id="inside"
      tone="surface"
      eyebrow="The dashboard"
      title="What you'll see when you open it"
      intro="One screen. Your assumptions on the left, the result on the right. It starts on the baseline, so you can change one thing at a time and watch what moves."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-10">
        <div className="relative self-start overflow-hidden rounded-xl border border-line shadow-card">
          <Image src="/landing/dashboard-light.jpg" alt="The Humanity Atlas dashboard on the baseline scenario" width={1600} height={1076} sizes="(max-width: 1024px) 100vw, 700px" className="h-auto w-full dark:hidden" priority={false} />
          <Image src="/landing/dashboard-dark.jpg" alt="The Humanity Atlas dashboard on the baseline scenario, dark theme" width={1600} height={1076} sizes="(max-width: 1024px) 100vw, 700px" className="hidden h-auto w-full dark:block" />
          {PINS.map((p) => (
            <span
              key={p.n}
              aria-hidden
              className="tnum absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-fg text-xs font-semibold text-surface ring-4 ring-surface/70 sm:h-7 sm:w-7"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              {p.n}
            </span>
          ))}
        </div>
        <ol className="space-y-6">
          {PINS.map((p) => (
            <li key={p.n} className="flex gap-3">
              <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fg text-xs font-semibold text-surface">{p.n}</span>
              <div>
                <p className="font-medium text-fg">{p.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-fg-2">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { t: "Compare", href: "/dashboard?v=1&t=compare", d: "Put up to four scenarios side by side, and see which changes explain the gap between any two." },
          { t: "Map", href: "/dashboard?v=1&t=map", d: "Draw any of the areas to scale on an equal-area world map, next to a country of similar size." },
          { t: "Method", href: "/dashboard?v=1&t=method", d: "Every formula, every data point with its year and source, and what the model leaves out." },
        ].map((x) => (
          <Link key={x.t} href={x.href} className="group rounded-xl border border-line bg-bg p-5 transition-colors hover:border-line-strong">
            <p className="flex items-center justify-between font-medium text-fg">
              {x.t}
              <ArrowRight size={15} aria-hidden className="text-fg-3 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg-2">{x.d}</p>
          </Link>
        ))}
      </div>
    </Section>
  );
}

function Questions() {
  return (
    <Section
      eyebrow="Starting points"
      title="Start with a question"
      intro="Each one opens the dashboard with one or two changes from the baseline, so the difference is easy to read."
    >
      <ul className="grid gap-3 md:grid-cols-2">
        {QUESTIONS.map(({ id, q }) => {
          const p = presetById(id)!;
          const r = computeScenario(presetInputs(p));
          const d = r.utilizationPct - base.utilizationPct;
          return (
            <li key={id}>
              <Link href={`/dashboard?v=1&preset=${id}`} className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-fg">{q}</p>
                  <p className="mt-0.5 text-sm text-fg-3">{p.description}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tnum text-lg font-semibold text-fg">{fmtPct(r.utilizationPct)}</p>
                  <p className="tnum text-xs text-fg-3">{Math.abs(d) < 0.05 ? "no change" : `${d > 0 ? "+" : "−"}${sig(Math.abs(d), 2)} pts`}</p>
                </div>
                <ArrowRight size={16} aria-hidden className="shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
              </Link>
            </li>
          );
        })}
        <li>
          <Link href="/dashboard" className="flex h-full items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong p-4 text-sm font-medium text-fg-2 transition-colors hover:text-fg">
            Or start from the baseline and build your own <ArrowRight size={15} aria-hidden />
          </Link>
        </li>
      </ul>
      <p className="mt-4 text-xs text-fg-3">Percentages are shares of Earth&apos;s land. Changes are percentage points against the baseline&apos;s {fmtPct(base.utilizationPct)}.</p>
    </Section>
  );
}

function Built() {
  const cols = [
    { t: "Real data, with dates", d: "Farmland comes from FAO land statistics for 2023 and 2024, and forest from FAO's 2025 Forest Resources Assessment. Each figure is labelled with its year." },
    { t: "Math you can check", d: "Housing is plain geometry. Food and forest are multipliers on today's figures. Every formula is written out in the Method view." },
    { t: "Honest about its limits", d: "It's a what-if model, not a forecast. It doesn't model soil, climate, water or trade, and it says so." },
  ];
  return (
    <Section id="built" tone="surface" eyebrow="How it's built" title="Simple enough to check, careful enough to trust">
      <div className="grid gap-8 md:grid-cols-3">
        {cols.map((c) => (
          <div key={c.t}>
            <p className="font-medium text-fg">{c.t}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-fg-2">{c.d}</p>
          </div>
        ))}
      </div>
      <Link href="/dashboard?v=1&t=method" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-fg hover:underline">
        Read the full method <ArrowRight size={14} aria-hidden />
      </Link>
    </Section>
  );
}

function FinalCta() {
  return (
    <section className="bg-bg">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-fg">See what your assumptions add up to.</h2>
          <p className="mt-1 text-fg-2">Pick a scenario, change one thing, and watch what moves.</p>
        </div>
        <Link href="/dashboard" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-fg px-5 text-sm font-medium text-surface hover:opacity-90">
          Open the dashboard <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-fg-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Built by{" "}
          <a href={PORTFOLIO} target="_blank" rel="noreferrer" className="font-medium text-fg-2 hover:text-fg">
            Aditya Hasija
          </a>
          . Land data from the FAO.
        </p>
        <a href={GITHUB} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-fg-2 hover:text-fg">
          Source on GitHub <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </footer>
  );
}

export function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect width="22" height="22" rx="6" fill="var(--text)" />
      <rect x="5" y="9" width="2" height="6" rx="1" fill="var(--c-residential)" />
      <rect x="8" y="9" width="3" height="6" rx="1" fill="var(--c-crop)" />
      <rect x="12" y="9" width="2" height="6" rx="1" fill="var(--c-pasture)" />
      <rect x="15" y="9" width="2.5" height="6" rx="1" fill="var(--c-forest)" />
    </svg>
  );
}

