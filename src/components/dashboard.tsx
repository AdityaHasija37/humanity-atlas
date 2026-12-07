"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CodeXml, Download, Link2, Moon, SlidersHorizontal, Sun, X } from "lucide-react";
import type { BundleId } from "@/data/baselines";
import { matchPreset, presetById, presetInputs } from "@/data/presets";
import { computeScenario, sensitivity } from "@/lib/model";
import { insights } from "@/lib/insights";
import { DEFAULT_INPUTS, decodeInputs, encodeInputs, type NumericKey, type ScenarioInputs } from "@/lib/schema";
import { MAX_SAVED, loadSaved, storeSaved, type SavedScenario } from "@/lib/saved";
import { downloadCsv, downloadPng } from "@/lib/export";
import { fmtPct } from "@/lib/format";
import { AssumptionsPanel } from "./assumptions-panel";
import { Overview } from "./overview";
import { CompareView } from "./compare-view";
import { MapView } from "./map-view";
import { MethodView } from "./method-view";
import { IconButton, btn, cx } from "./ui";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "compare", label: "Compare" },
  { id: "map", label: "Map" },
  { id: "method", label: "Method" },
] as const;
type TabId = (typeof TABS)[number]["id"];
const isTab = (t: string | null): t is TabId => TABS.some((x) => x.id === t);

const GITHUB = "https://github.com/AdityaHasija37/humanity-atlas";

function sameInputs(a: ScenarioInputs, b: ScenarioInputs) {
  return (Object.keys(DEFAULT_INPUTS) as (keyof ScenarioInputs)[]).every((k) => a[k] === b[k]);
}

function buildSearch(inputs: ScenarioInputs, tab: TabId) {
  const preset = matchPreset(inputs);
  const p = encodeInputs(inputs, preset?.id);
  if (preset) for (const k of [...p.keys()]) if (!["v", "preset", "b"].includes(k)) p.delete(k);
  if (tab !== "overview") p.set("t", tab);
  return `?${p.toString()}`;
}

function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const preset = presetById(p.get("preset"));
  const inputs = decodeInputs(p, preset ? presetInputs(preset) : DEFAULT_INPUTS);
  const t = p.get("t");
  return { inputs, tab: isTab(t) ? t : ("overview" as TabId) };
}

/* Theme lives on <html data-theme>, set before paint by the layout script. */
const themeListeners = new Set<() => void>();
function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      themeListeners.add(cb);
      return () => themeListeners.delete(cb);
    },
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("ha.theme", next);
    } catch {}
    themeListeners.forEach((l) => l());
  };
  return [theme, toggle] as const;
}

export function Dashboard() {
  const [inputs, setInputs] = useState<ScenarioInputs>(DEFAULT_INPUTS);
  const [tab, setTab] = useState<TabId>("overview");
  const [saved, setSaved] = useState<SavedScenario[]>([]);
  const [flashKey, setFlashKey] = useState<{ key: NumericKey; n: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const sheet = useRef<HTMLDialogElement>(null);
  const hydrated = useRef(false);
  const replaceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const baselineInputs = useMemo(() => ({ ...DEFAULT_INPUTS, bundle: inputs.bundle }), [inputs.bundle]);
  const r = useMemo(() => computeScenario(inputs), [inputs]);
  const base = useMemo(() => computeScenario(baselineInputs), [baselineInputs]);
  const sens = useMemo(() => sensitivity(inputs), [inputs]);
  const notes = useMemo(() => insights(r, sens), [r, sens]);
  const changed = !sameInputs(inputs, baselineInputs);

  const preset = matchPreset(inputs);
  const savedMatch = saved.find((s) => sameInputs(s.inputs, inputs));
  const scenarioId = preset?.id ?? savedMatch?.id ?? "custom";
  const scenarioName = preset?.name ?? savedMatch?.name ?? "Custom scenario";
  const scenarioNote = preset?.description ?? (savedMatch ? "Saved in this browser." : "Your own mix of assumptions.");

  const heading =
    tab === "method"
      ? { title: "Method and data", note: "How the numbers are built, where they come from, and what the model leaves out." }
      : tab === "compare"
        ? { title: "Compare scenarios", note: `“Current” is ${scenarioId === "custom" ? "your custom scenario" : scenarioName} from the assumptions panel.` }
        : { title: scenarioName, note: scenarioNote };

  useEffect(() => {
    const apply = () => {
      const s = readUrl();
      setInputs(s.inputs);
      setTab(s.tab);
    };
    const init = () => {
      apply();
      setSaved(loadSaved());
      hydrated.current = true;
    };
    init();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);

  const writeUrl = useCallback((next: ScenarioInputs, nextTab: TabId, mode: "push" | "replace") => {
    if (!hydrated.current) return;
    const search = buildSearch(next, nextTab);
    if (search === window.location.search) return;
    const url = `${window.location.pathname}${search}`;
    clearTimeout(replaceTimer.current);
    if (mode === "push") window.history.pushState(null, "", url);
    else replaceTimer.current = setTimeout(() => window.history.replaceState(null, "", url), 250);
  }, []);

  const update = (next: ScenarioInputs, mode: "push" | "replace") => {
    setInputs(next);
    writeUrl(next, tab, mode);
  };
  const goTab = (t: TabId) => {
    setTab(t);
    writeUrl(inputs, t, "push");
    window.scrollTo({ top: 0 });
  };
  const flash = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };

  const onPick = (id: string) => {
    const p = presetById(id);
    if (p) return update(presetInputs(p, inputs.bundle), "push");
    const s = saved.find((x) => x.id === id);
    if (s) update(s.inputs, "push");
  };
  const onSave = (name: string) => {
    const entry: SavedScenario = { id: `s-${Date.now().toString(36)}`, name, inputs, savedAt: Date.now() };
    const next = [entry, ...saved.filter((s) => s.name !== name)].slice(0, MAX_SAVED);
    setSaved(next);
    storeSaved(next);
    flash(`Saved “${name}”. Find it in Compare.`);
  };
  const onDelete = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    storeSaved(next);
  };
  const focusControl = (k: NumericKey) => {
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (!desktop) sheet.current?.showModal();
    setFlashKey({ key: k, n: Date.now() });
    requestAnimationFrame(() => {
      const root = desktop ? document.getElementById("panel-desktop") : sheet.current;
      const el = root?.querySelector<HTMLInputElement>(`[data-control="${k}"] input[type=range]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
    });
  };
  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${buildSearch(inputs, tab)}`;
    try {
      await navigator.clipboard.writeText(url);
      flash("Link copied. It opens this exact scenario.");
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const panel = (idPrefix: string) => (
    <AssumptionsPanel
      idPrefix={idPrefix}
      inputs={inputs}
      baseline={baselineInputs}
      scenarioId={scenarioId}
      saved={saved}
      flashKey={flashKey}
      onChange={(k, v) => update({ ...inputs, [k]: v }, "replace")}
      onBundle={(b: BundleId) => update({ ...inputs, bundle: b }, "push")}
      onPick={onPick}
      onReset={() => update({ ...DEFAULT_INPUTS }, "push")}
      onSave={onSave}
    />
  );

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-5">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Humanity Atlas home">
            <Mark />
            <span className="text-sm font-semibold text-fg">Humanity Atlas</span>
          </Link>
          <nav aria-label="Views" className="ml-4 hidden items-center gap-1 md:flex">
            <Tabs tab={tab} onTab={goTab} />
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={copyLink} className={cx(btn.base, btn.ghost)}>
              <Link2 size={14} aria-hidden /> <span className="hidden sm:inline">Share</span>
              <span className="sr-only sm:hidden">Copy share link</span>
            </button>
            <div className="relative">
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" className={cx(btn.base, btn.ghost)}>
                <Download size={14} aria-hidden /> <span className="hidden sm:inline">Export</span>
                <span className="sr-only sm:hidden">Export</span>
              </button>
              {menu && (
                <>
                  <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setMenu(false)} />
                  <div role="menu" className="absolute right-0 z-50 mt-1.5 w-52 rounded-lg border border-line bg-surface p-1 shadow-lg">
                    <MenuItem
                      label="Summary image (PNG)"
                      onClick={() => {
                        setMenu(false);
                        downloadPng(r).catch(() => flash("Couldn't render the image."));
                      }}
                    />
                    <MenuItem
                      label="All numbers (CSV)"
                      onClick={() => {
                        setMenu(false);
                        downloadCsv(r);
                      }}
                    />
                  </div>
                </>
              )}
            </div>
            <IconButton label={theme === "dark" ? "Use light theme" : "Use dark theme"} onClick={toggleTheme}>
              {theme === "dark" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
            </IconButton>
            <a href={GITHUB} target="_blank" rel="noreferrer" aria-label="Source on GitHub" title="Source on GitHub" className="hidden h-8 w-8 items-center justify-center rounded-lg text-fg-2 hover:bg-surface-2 hover:text-fg sm:inline-flex">
              <CodeXml size={16} aria-hidden />
            </a>
          </div>
        </div>
        <nav aria-label="Views" className="scroll-thin flex gap-1 overflow-x-auto border-t border-line px-3 py-1.5 md:hidden">
          <Tabs tab={tab} onTab={goTab} />
        </nav>
      </header>

      <div className="lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside id="panel-desktop" aria-label="Assumptions" className="sticky top-14 hidden h-[calc(100vh-3.5rem)] border-r border-line bg-surface lg:block">
          {panel("d")}
        </aside>

        <main className="min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:pb-10">
          <div className="mx-auto max-w-6xl">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight text-fg">{heading.title}</h1>
                <p className="mt-0.5 text-sm text-fg-3">{heading.note}</p>
              </div>
              {tab !== "method" && <p className="text-xs text-fg-3">8.3 billion people · What-if model, not a forecast</p>}
            </div>

            {tab === "overview" && <Overview r={r} base={base} changed={changed} sens={sens} notes={notes} onFocusControl={focusControl} />}
            {tab === "compare" && <CompareView current={inputs} saved={saved} onLoad={(i) => update(i, "push")} onDelete={onDelete} />}
            {tab === "map" && <MapView r={r} />}
            {tab === "method" && <MethodView bundle={inputs.bundle} />}
          </div>
        </main>
      </div>

      {/* Mobile: assumptions live in a bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => sheet.current?.showModal()} className="flex w-full items-center justify-between rounded-lg bg-fg px-4 py-2.5 text-sm font-medium text-surface">
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={15} aria-hidden /> Assumptions
          </span>
          <span className="tnum opacity-80">{fmtPct(r.utilizationPct)} of land</span>
        </button>
      </div>
      <dialog
        ref={sheet}
        aria-label="Assumptions"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-0 mt-auto h-[85dvh] max-h-none w-full max-w-none rounded-t-2xl border-t border-line bg-surface p-0 text-fg lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <span className="tnum text-sm font-semibold">
              {fmtPct(r.utilizationPct)} <span className="font-normal text-fg-3">of Earth&apos;s land</span>
            </span>
            <IconButton label="Close assumptions" onClick={() => sheet.current?.close()}>
              <X size={16} aria-hidden />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1">{panel("m")}</div>
        </div>
      </dialog>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">
        {toast && <div className="rounded-lg bg-fg px-4 py-2 text-sm text-surface shadow-lg">{toast}</div>}
      </div>
    </div>
  );
}

function Tabs({ tab, onTab }: { tab: TabId; onTab: (t: TabId) => void }) {
  return (
    <>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-current={tab === t.id ? "page" : undefined}
          onClick={() => onTab(t.id)}
          className={cx(
            "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            tab === t.id ? "bg-surface-2 text-fg ring-1 ring-line" : "text-fg-3 hover:text-fg",
          )}
        >
          {t.label}
        </button>
      ))}
    </>
  );
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="block w-full rounded-md px-3 py-2 text-left text-sm text-fg-2 hover:bg-surface-2 hover:text-fg">
      {label}
    </button>
  );
}

/** Small land-use mark: the five categories as a stacked bar inside a rounded square. */
function Mark() {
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
