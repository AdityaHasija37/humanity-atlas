import { DEFAULT_INPUTS, type NumericKey, type ScenarioInputs } from "@/lib/schema";

export interface Preset {
  id: string;
  name: string;
  tag: string;
  description: string;
  /** Only the values that differ from the Family Tower baseline. */
  overrides: Partial<Record<NumericKey, number>>;
}

/** Mirrors scenario_presets.json from the starter kit. */
export const PRESETS: Preset[] = [
  {
    id: "family-tower",
    name: "Baseline",
    tag: "Shared homes",
    description: "3.5 people per home in 20-floor towers, with today's farm and forest land.",
    overrides: {},
  },
  {
    id: "private-studio",
    name: "Everyone lives alone",
    tag: "Housing",
    description: "One home per person, 3 homes per floor.",
    overrides: { peoplePerHome: 1, unitsPerFloor: 3 },
  },
  {
    id: "vertical-megacity",
    name: "Dense megacities",
    tag: "Cities",
    description: "50-floor towers and 60 m² of city land per person.",
    overrides: { floors: 50, urbanM2PerPerson: 60 },
  },
  {
    id: "garden-city",
    name: "Spacious garden cities",
    tag: "Cities",
    description: "10-floor towers and 250 m² of city land per person.",
    overrides: { floors: 10, urbanM2PerPerson: 250 },
  },
  {
    id: "lower-pasture",
    name: "Half the grazing land",
    tag: "Food",
    description: "Grazing demand cut by 50%. A what-if, not a diet forecast.",
    overrides: { pastureDemandFactor: 0.5 },
  },
  {
    id: "forest-recovery",
    name: "Restore more forest",
    tag: "Forest",
    description: "Protect 20% more forest than today.",
    overrides: { forestTargetFactor: 1.2 },
  },
];

export function presetInputs(preset: Preset, bundle = DEFAULT_INPUTS.bundle): ScenarioInputs {
  return { ...DEFAULT_INPUTS, ...preset.overrides, bundle };
}

export function presetById(id: string | null | undefined): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** Which preset (if any) exactly matches these inputs, ignoring the data bundle. */
export function matchPreset(inputs: ScenarioInputs): Preset | undefined {
  return PRESETS.find((p) => {
    const target = presetInputs(p, inputs.bundle);
    return (Object.keys(DEFAULT_INPUTS) as (keyof ScenarioInputs)[]).every((k) => target[k] === inputs[k]);
  });
}
