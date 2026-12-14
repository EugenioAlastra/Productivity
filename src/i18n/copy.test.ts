import { describe, expect, it } from "vitest";
import { copy, intlLocale, txf } from "./copy";

describe("translations", () => {
  it("defines exactly the same keys in Spanish and English", () => {
    expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy.es).sort());
  });

  it("has no empty texts", () => {
    for (const dictionary of [copy.es, copy.en])
      for (const [key, value] of Object.entries(dictionary))
        expect(value.trim(), key).not.toBe("");
  });

  it("uses the same placeholders in both languages", () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(copy.es) as (keyof typeof copy.es)[])
      expect(placeholders(copy.en[key]), key).toEqual(placeholders(copy.es[key]));
  });

  it("interpolates values", () => {
    expect(txf("es", "goalDaysLeft", { days: 3, name: "Tesis" })).toBe(
      "Faltan 3 días para “Tesis”.",
    );
    expect(txf("en", "quarterShort", { n: 2 })).toBe("Q2");
  });

  it("maps app languages to Intl locales", () => {
    expect(intlLocale("es")).toBe("es-AR");
    expect(intlLocale("en")).toBe("en-US");
  });
});
