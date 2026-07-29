import { describe, expect, it } from "vitest";
import {
  parseFinancialMovements,
  parseFinancialSpeech,
} from "./financeVoice";

const now = new Date("2026-07-28T12:00:00");

describe("dictado financiero mediante texto", () => {
  it.each([
    "Gasté 10.000 pesos en comida y me entraron 100.000 pesos por el sueldo.",
    "I spent 10,000 pesos on food and received 100,000 pesos from my salary.",
  ])("interpreta el ejemplo obligatorio en ambos idiomas: %s", (text) => {
    const drafts = parseFinancialMovements(text, "ARS", now);
    expect(drafts).toMatchObject([
      {
        type: "expense",
        amountMinor: 1_000_000,
        currency: "ARS",
        classification: "fixed",
        categoryName: "food",
        description: "food",
      },
      {
        type: "income",
        amountMinor: 10_000_000,
        currency: "ARS",
        classification: "fixed",
        categoryName: "salary",
        description: "salary",
      },
    ]);
    expect(
      drafts.reduce(
        (balance, draft) =>
          balance +
          (draft.type === "income" ? 1 : -1) * (draft.amountMinor ?? 0),
        0,
      ),
    ).toBe(9_000_000);
  });

  it.each([
    ["Pagué 2.000 pesos por café", "expense"],
    ["Me cobraron 2.000 pesos", "expense"],
    ["Aboné 2.000 pesos", "expense"],
    ["I was charged 2,000 pesos", "expense"],
    ["Recibí 2.000 pesos", "income"],
    ["Me pagaron 2.000 pesos", "income"],
    ["I got paid 2,000 pesos", "income"],
    ["I sold a bike for 2,000 pesos", "income"],
  ] as const)("detecta tipo para %s", (text, type) => {
    expect(parseFinancialSpeech(text, "ARS", now).type).toBe(type);
  });

  it("separa conectores, puntuación y cambios de verbo", () => {
    expect(
      parseFinancialMovements(
        "Gasté 1000 pesos. También pagué 2000 pesos, I received 5,000 pesos",
        "ARS",
        now,
      ),
    ).toHaveLength(3);
  });

  it("no divide una descripción con y/and", () => {
    expect(
      parseFinancialMovements(
        "Gasté 20.000 pesos en comida y bebida.",
        "ARS",
        now,
      ),
    ).toHaveLength(1);
    expect(
      parseFinancialMovements(
        "I spent 20,000 pesos on food and drinks.",
        "ARS",
        now,
      ),
    ).toHaveLength(1);
  });

  it.each([
    ["Gasté diez mil pesos", 1_000_000],
    ["Gasté cien mil pesos", 10_000_000],
    ["I spent ten thousand pesos", 1_000_000],
    ["I spent 100k pesos", 10_000_000],
    ["I spent 100000 pesos", 10_000_000],
  ] as const)("reconoce el importe %s", (text, amountMinor) => {
    expect(parseFinancialSpeech(text, "ARS", now).amountMinor).toBe(
      amountMinor,
    );
  });

  it("reconoce moneda, fecha y medio de pago en ambos idiomas", () => {
    expect(
      parseFinancialSpeech(
        "I paid 50 dollars by card yesterday",
        "ARS",
        now,
      ),
    ).toMatchObject({
      currency: "USD",
      date: "2026-07-27",
      paymentMethod: "card",
    });
    expect(
      parseFinancialSpeech(
        "Pagué 50 USD por transferencia ayer",
        "ARS",
        now,
      ),
    ).toMatchObject({
      currency: "USD",
      date: "2026-07-27",
      paymentMethod: "transfer",
    });
  });

  it("mantiene un movimiento sin importe para corregirlo", () => {
    expect(parseFinancialMovements("Compré ropa", "EUR", now)).toMatchObject([
      { type: "expense", currency: "EUR", amountMinor: undefined },
    ]);
  });
});
