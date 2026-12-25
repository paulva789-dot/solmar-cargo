import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

/** Theme with system default, persisted when storage is available. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem("sm-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      /* storage unavailable */
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Saved only when the visitor chooses, so everyone else keeps following their system.
  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      localStorage.setItem("sm-theme", next);
    } catch {
      /* storage unavailable */
    }
  };

  return [theme, toggle] as const;
}
