import { describe, expect, it } from "vitest";
import { calculateExpression } from "./calculator";

describe("calculadora de importes", () => {
  it("respeta precedencia, paréntesis y decimales con coma", () => {
    expect(calculateExpression("(10 + 5) * 2")).toBe(30);
    expect(calculateExpression("10,5 + 2.25")).toBe(12.75);
  });

  it("permite porcentajes como operandos", () => {
    expect(calculateExpression("250 * 20% + 10")).toBe(60);
  });

  it("acepta los símbolos mostrados por el teclado táctil", () => {
    expect(calculateExpression("(12 − 2) × 3 ÷ 2")).toBe(15);
  });

  it("rechaza expresiones incompletas y división por cero", () => {
    expect(() => calculateExpression("2 +")).toThrow();
    expect(() => calculateExpression("8 / 0")).toThrow();
  });
});
