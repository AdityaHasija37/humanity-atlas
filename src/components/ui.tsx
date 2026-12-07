"use client";

import { useState, type ReactNode } from "react";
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

export function Card({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} aria-label={typeof title === "string" ? title : undefined} className={cx("rounded-xl border border-line bg-surface shadow-card", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-fg">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-fg-3">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cx("px-5 pb-5", title || action ? "pt-4" : "pt-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Swatch({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cx("inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]", className)} style={{ background: color }} />;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "sm",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  size?: "xs" | "sm";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-md font-medium transition-colors",
            size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
            value === o.value ? "bg-surface text-fg shadow-card" : "text-fg-3 hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Neutral change indicator: direction and size, no good/bad colour judgement. */
export function Delta({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  if (Math.abs(value) < 1e-9) return <span className={cx("text-xs text-fg-3", className)}>no change</span>;
  return (
    <span className={cx("tnum inline-flex items-center gap-0.5 text-xs font-medium text-fg-2", className)}>
      <span aria-hidden>{value > 0 ? "▲" : "▼"}</span>
      <span className="sr-only">{value > 0 ? "up" : "down"}</span>
      {format(Math.abs(value))}
    </span>
  );
}

/** Hover tooltip anchored to a relative container. Flips to stay inside it. */
export function useTip() {
  // A callback ref held in state, so handlers can read the container without touching refs during render.
  const [el, ref] = useState<HTMLDivElement | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; flip: boolean; content: ReactNode } | null>(null);
  const on = (content: ReactNode) => ({
    onMouseMove: (e: React.MouseEvent) => {
      if (!el) return;
      const b = el.getBoundingClientRect();
      const x = e.clientX - b.left;
      setTip({ x, y: e.clientY - b.top, flip: x > b.width - 220, content });
    },
    onMouseLeave: () => setTip(null),
  });
  const node = tip ? (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-30 w-max max-w-[240px] rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-fg-2 shadow-lg"
      style={{ left: tip.x, top: tip.y, transform: `translate(${tip.flip ? "calc(-100% - 12px)" : "12px"}, calc(-100% - 8px))` }}
    >
      {tip.content}
    </div>
  ) : null;
  return [ref, on, node] as const;
}

export function TipRow({ color, label, value }: { color?: string; label: ReactNode; value: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      {color && <Swatch color={color} />}
      <span>{label}</span>
      <span className="tnum ml-auto pl-3 font-medium text-fg">{value}</span>
    </span>
  );
}

export function IconButton({ label, children, onClick, className }: { label: string; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx("inline-flex h-8 w-8 items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg", className)}
    >
      {children}
    </button>
  );
}

export const btn = {
  base: "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors disabled:opacity-40",
  primary: "bg-fg text-surface hover:opacity-90",
  ghost: "border border-line bg-surface text-fg hover:bg-surface-2",
};
