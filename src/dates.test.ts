import { describe, expect, it } from "vitest";
import { formatDisplayDate, formatDisplayTime, parseDisplayDate } from "./dates";

describe("formato universal de fecha", () => {
  it("muestra siempre DD/MM/AAAA", () => {
    expect(formatDisplayDate("2026-01-01")).toBe("01/01/2026");
    expect(formatDisplayDate("2026-07-09")).toBe("09/07/2026");
    expect(formatDisplayDate("2026-12-31")).toBe("31/12/2026");
  });

  it("evita desplazamientos por zona horaria en fechas normalizadas", () => {
    expect(formatDisplayDate("2026-07-29")).toBe("29/07/2026");
  });

  it("valida y normaliza la entrada visible", () => {
    expect(parseDisplayDate("29/07/2026")).toBe("2026-07-29");
    expect(parseDisplayDate("31/02/2026")).toBeUndefined();
  });

  it("muestra la hora local con hora y minuto", () => {
    expect(formatDisplayTime(new Date(2026, 7, 5, 9, 4, 37))).toBe("09:04");
  });
});
