/**
 * Plain-language takeaways for the current scenario. Rule-based and tested, so
 * every sentence on screen is derived from the model rather than written by hand.
 */
import { CONTROL_BY_KEY } from "./schema";
import { sensitivity, type ScenarioResult, type Sensitivity } from "./model";
import { fmtKm2, fmtPct } from "./format";

export interface Insight {
  id: "lever" | "binding" | "largest" | "fit";
  text: string;
}

export function largestUse(r: ScenarioResult) {
  const uses = [
    { name: "City land", km2: r.urbanAreaKm2 },
    { name: "Cropland", km2: r.croplandKm2 },
    { name: "Pasture", km2: r.pastureKm2 },
    { name: "Forest", km2: r.forestOutsideUrbanKm2 },
  ];
  return uses.reduce((a, b) => (b.km2 > a.km2 ? b : a));
}

export function insights(r: ScenarioResult, sens: Sensitivity[] = sensitivity(r.inputs)): Insight[] {
  const out: Insight[] = [];

  const top = sens[0];
  if (top && top.swingKm2 > 0) {
    out.push({
      id: "lever",
      text: `${CONTROL_BY_KEY[top.key].label} is the biggest lever. Across its range the total moves by ${fmtKm2(top.swingKm2)}.`,
    });
  }

  out.push(
    r.urbanBinding === "services"
      ? {
          id: "binding",
          text: `City size is set by the ${r.inputs.urbanM2PerPerson} m² per person allowance, not by housing. Taller towers change the tower count but not the city.`,
        }
      : { id: "binding", text: "Housing sets city size here, so denser buildings do shrink the city." },
  );

  const big = largestUse(r);
  out.push({ id: "largest", text: `${big.name} is the largest single use, ${fmtPct((100 * big.km2) / r.totalAllocatedKm2, 0)} of the land allocated.` });

  out.push(
    r.exceedsLand
      ? { id: "fit", text: `This needs ${fmtKm2(-r.remainingKm2)} more land than Earth has.` }
      : { id: "fit", text: `${fmtKm2(r.remainingKm2)} is left unallocated, and that includes ice, desert and mountains.` },
  );

  return out;
}
