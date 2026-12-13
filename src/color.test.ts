import { describe, expect, it } from "vitest";
import { contrastRatio, deriveThemePalette, normalizeHexColor } from "./color";

describe("normalizeHexColor", () => {
  it("normaliza colores hexadecimales con o sin numeral", () => {
    expect(normalizeHexColor("#C7A75A")).toBe("#c7a75a");
    expect(normalizeHexColor(" c7a75a ")).toBe("#c7a75a");
  });

  it("rechaza valores que no tienen seis digitos hexadecimales", () => {
    expect(normalizeHexColor("#fff")).toBeNull();
    expect(normalizeHexColor("#c7a75z")).toBeNull();
    expect(normalizeHexColor("")).toBeNull();
  });
});

describe("deriveThemePalette", () => {
  it("deriva superficies azules y texto legible desde un fondo azul oscuro", () => {
    const palette = deriveThemePalette("#0d3048", "#c7a75a");
    expect(palette.bg).toBe("#0d3048");
    expect(palette.surface).not.toBe("#191a16");
    expect(palette.surface2).not.toBe("#24251f");
    expect(contrastRatio(palette.surface, palette.text)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.surface2, palette.muted)).toBeGreaterThanOrEqual(4.5);
  });

  it("adapta texto, bordes y controles a fondos claros", () => {
    const palette = deriveThemePalette("#e7f0ff", "#163b70");
    expect(palette.text).toBe("#171815");
    expect(palette.border).not.toBe("#32332c");
    expect(contrastRatio(palette.surface, palette.text)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#163b70", palette.accentText)).toBeGreaterThanOrEqual(4.5);
  });
});
