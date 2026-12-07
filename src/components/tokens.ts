/** Shared class names and data colours. No "use client", so server components can read the values. */
import type { SegmentId } from "@/lib/model";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export const SEGMENTS: Record<SegmentId, { label: string; color: string }> = {
  residential: { label: "Homes", color: "var(--c-residential)" },
  urbanOther: { label: "Rest of city", color: "var(--c-urban)" },
  cropland: { label: "Cropland", color: "var(--c-crop)" },
  pasture: { label: "Pasture", color: "var(--c-pasture)" },
  forest: { label: "Forest", color: "var(--c-forest)" },
};

export const btn = {
  base: "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors disabled:opacity-40",
  primary: "bg-fg text-surface hover:opacity-90",
  ghost: "border border-line bg-surface text-fg hover:bg-surface-2",
};
