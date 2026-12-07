/** Saved scenarios live in this browser only. Storage can be unavailable, so every access is guarded. */
import { ScenarioSchema, type ScenarioInputs } from "./schema";

export interface SavedScenario {
  id: string;
  name: string;
  inputs: ScenarioInputs;
  savedAt: number;
}

const KEY = "ha.saved.v1";
export const MAX_SAVED = 8;

export function parseSaved(raw: string | null): SavedScenario[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.flatMap((x) => {
      const inputs = ScenarioSchema.safeParse(x?.inputs);
      if (!inputs.success || typeof x.id !== "string" || typeof x.name !== "string") return [];
      return [{ id: x.id, name: x.name.slice(0, 60), inputs: inputs.data, savedAt: Number(x.savedAt) || 0 }];
    });
  } catch {
    return [];
  }
}

export function loadSaved(): SavedScenario[] {
  try {
    return parseSaved(window.localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function storeSaved(list: SavedScenario[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode or storage full: the list still works for this visit */
  }
}
