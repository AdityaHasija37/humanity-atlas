"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "./ui";

/* Theme lives on <html data-theme>, set before paint by the layout script. */
const themeListeners = new Set<() => void>();
export function useTheme() {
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

export function ThemeToggle() {
  const [theme, toggle] = useTheme();
  return (
    <IconButton label={theme === "dark" ? "Use light theme" : "Use dark theme"} onClick={toggle}>
      {theme === "dark" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
    </IconButton>
  );
}
