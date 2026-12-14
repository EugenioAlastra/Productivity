import { useEffect } from "react";
import { deriveThemePalette } from "../color";
import type { Profile } from "../domain";

/** Applies the profile's theme, colours and language to the document. */
export function useProfileTheme(profile: Profile | null | undefined) {
  const themeSetting = profile?.theme;
  const accent = profile?.accent;
  const background = profile?.background;
  const locale = profile?.language;
  const animations = profile?.animationsEnabled !== false;
  useEffect(() => {
    document.documentElement.dataset.motion = animations ? "on" : "off";
  }, [animations]);
  useEffect(() => {
    if (!themeSetting || !accent || !locale) return;
    const theme =
      themeSetting === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : themeSetting;
    document.documentElement.dataset.theme = theme;
    const palette = deriveThemePalette(
      background ?? (theme === "dark" ? "#11120f" : "#f4f1e9"),
      accent,
    );
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--accent", accent);
    rootStyle.setProperty("--accent-text", palette.accentText);
    rootStyle.setProperty("--bg", palette.bg);
    rootStyle.setProperty("--surface", palette.surface);
    rootStyle.setProperty("--surface-2", palette.surface2);
    rootStyle.setProperty("--text", palette.text);
    rootStyle.setProperty("--muted", palette.muted);
    rootStyle.setProperty("--border", palette.border);
    rootStyle.setProperty("--line", palette.line);
    rootStyle.setProperty("--shadow", palette.shadow);
    document.documentElement.lang = locale;
  }, [themeSetting, accent, background, locale]);
}

/** Animations are on unless the user turned them off or the OS asks for reduced motion. */
export function motionEnabled(profile: Pick<Profile, "animationsEnabled"> | undefined) {
  if (profile?.animationsEnabled === false) return false;
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
