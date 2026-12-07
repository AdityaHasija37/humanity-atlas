import { describe, expect, it } from "vitest";
import { computeScenario } from "@/lib/model";
import { insights, largestUse } from "@/lib/insights";
import { parseSaved } from "@/lib/saved";
import { DEFAULT_INPUTS } from "@/lib/schema";

describe("insights", () => {
  const base = computeScenario(DEFAULT_INPUTS);

  it("names the biggest lever from the sensitivity sweep", () => {
    const lever = insights(base).find((n) => n.id === "lever");
    expect(lever?.text).toMatch(/is the biggest lever/);
  });

  it("explains that the city allowance, not housing, sets city size by default", () => {
    expect(base.urbanBinding).toBe("services");
    expect(insights(base).find((n) => n.id === "binding")?.text).toContain("150 m² per person allowance");
  });

  it("switches the explanation when housing sets city size", () => {
    const r = computeScenario({ ...DEFAULT_INPUTS, urbanM2PerPerson: 30, floors: 1, siteMultiplier: 8 });
    expect(r.urbanBinding).toBe("housing");
    expect(insights(r).find((n) => n.id === "binding")?.text).toContain("Housing sets city size");
  });

  it("finds the largest single use, and it changes with the forest target", () => {
    expect(largestUse(base).name).toBe("Forest");
    const lowForest = computeScenario({ ...DEFAULT_INPUTS, forestTargetFactor: 0.5 });
    expect(largestUse(lowForest).name).toBe("Pasture");
  });

  it("reports overshoot when the scenario exceeds Earth's land", () => {
    const r = computeScenario({ ...DEFAULT_INPUTS, croplandDemandFactor: 1.5, cropYieldFactor: 0.7, pastureDemandFactor: 1.5, pastureProductivityFactor: 0.7, forestTargetFactor: 1.5 });
    expect(r.exceedsLand).toBe(true);
    expect(insights(r).find((n) => n.id === "fit")?.text).toMatch(/more land than Earth has/);
  });
});

describe("saved scenarios", () => {
  it("keeps valid entries and drops malformed or out-of-range ones", () => {
    const raw = JSON.stringify([
      { id: "a", name: "Mine", inputs: DEFAULT_INPUTS, savedAt: 1 },
      { id: "b", name: "Bad floors", inputs: { ...DEFAULT_INPUTS, floors: 0 }, savedAt: 2 },
      { id: 3, name: "Bad id", inputs: DEFAULT_INPUTS },
      "junk",
    ]);
    const list = parseSaved(raw);
    expect(list.map((s) => s.id)).toEqual(["a"]);
  });

  it("survives empty or corrupt storage", () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved("{not json")).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
  });
});
