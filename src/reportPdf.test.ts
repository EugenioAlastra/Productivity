import { describe, expect, it } from "vitest";
import { contrastRatio } from "./color";
import { type PdfPalette, invertPalette, paletteFor, paletteMode } from "./reportPdf";

const blue: PdfPalette = {
  bg: "#0c2c44",
  surface: "#1a3a52",
  surface2: "#284860",
  text: "#f7f8f6",
  muted: "#b0bcc6",
  accent: "#f2f3ea",
  accentText: "#171815",
  positive: "#3dd68c",
  negative: "#f2777a",
};

describe("PDF claro u oscuro", () => {
  it("invierte azul con acento crema: fondo crema, texto y barras azules", () => {
    const light = invertPalette(blue);
    expect(light.bg).toBe("#f2f3ea");
    expect(light.text).toBe("#0c2c44");
    expect(light.accent).toBe("#0c2c44");
    expect(paletteMode(light)).toBe("light");
    expect(contrastRatio(light.muted, light.bg)).toBeGreaterThan(3);
    expect(contrastRatio(light.positive, light.bg)).toBeGreaterThan(3);
    expect(contrastRatio(light.negative, light.bg)).toBeGreaterThan(3);
  });

  it("con un acento fuerte usa un tono claro de fondo, no el acento puro", () => {
    const light = invertPalette({ ...blue, bg: "#11120f", accent: "#c7a75a" });
    expect(light.bg).not.toBe("#c7a75a");
    expect(paletteMode(light)).toBe("light");
    expect(contrastRatio(light.text, light.bg)).toBeGreaterThan(7);
  });

  it("devuelve la paleta de la app cuando ya está en el modo pedido", () => {
    expect(paletteFor(blue, "dark")).toBe(blue);
    expect(paletteFor(blue, "light").bg).toBe("#f2f3ea");
    const fromLightTheme = paletteFor({ ...blue, bg: "#f6f4ee", text: "#171815" }, "dark");
    expect(paletteMode(fromLightTheme)).toBe("dark");
  });
});
