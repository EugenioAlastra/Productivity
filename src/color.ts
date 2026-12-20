const HEX_COLOR = /^#?([0-9a-f]{6})$/i;

export function normalizeHexColor(value: string): string | null {
  const match = value.trim().match(HEX_COLOR);
  return match ? `#${match[1].toLowerCase()}` : null;
}

type Rgb = { r: number; g: number; b: number };
export type ThemePalette = { bg: string; surface: string; surface2: string; text: string; muted: string; border: string; line: string; shadow: string; accentText: string };

function fromHex(hex: string): Rgb {
  return { r: Number.parseInt(hex.slice(1, 3), 16), g: Number.parseInt(hex.slice(3, 5), 16), b: Number.parseInt(hex.slice(5, 7), 16) };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function mix(source: Rgb, target: Rgb, amount: number): Rgb {
  return { r: source.r + (target.r - source.r) * amount, g: source.g + (target.g - source.g) * amount, b: source.b + (target.b - source.b) * amount };
}

function luminance({ r, g, b }: Rgb): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function contrastRatio(first: string, second: string): number {
  const firstLuminance = luminance(fromHex(first));
  const secondLuminance = luminance(fromHex(second));
  return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05);
}

/** Creates a complete, accessible UI palette from the selected background. */
export function deriveThemePalette(background: string, accent: string): ThemePalette {
  const normalizedBackground = normalizeHexColor(background) ?? "#11120f";
  const normalizedAccent = normalizeHexColor(accent) ?? "#c7a75a";
  const base = fromHex(normalizedBackground);
  const dark = luminance(base) < 0.36;
  const endpoint = dark ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
  const border = toHex(mix(base, endpoint, dark ? 0.16 : 0.14));
  return {
    bg: normalizedBackground,
    surface: toHex(mix(base, endpoint, dark ? 0.055 : 0.025)),
    surface2: toHex(mix(base, endpoint, dark ? 0.11 : 0.065)),
    text: dark ? "#f7f8f6" : "#171815",
    muted: toHex(mix(base, endpoint, dark ? 0.68 : 0.58)),
    border,
    line: border,
    shadow: dark ? "0 22px 70px rgba(0, 0, 0, .28)" : "0 18px 50px rgba(20, 24, 18, .10)",
    accentText: contrastRatio(normalizedAccent, "#171815") >= contrastRatio(normalizedAccent, "#ffffff") ? "#171815" : "#ffffff",
  };
}

/** Mixes two hex colors; `amount` 0 keeps the first, 1 gives the second. */
export function mixHex(first: string, second: string, amount: number): string {
  return toHex(mix(fromHex(first), fromHex(second), amount));
}

/** Relative luminance from 0 (black) to 1 (white). */
export function hexLuminance(hex: string): number {
  return luminance(fromHex(hex));
}
