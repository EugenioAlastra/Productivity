import { describe, expect, it } from "vitest";
import {
  analyzeFinancialMovements,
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

  it.each([
    "Me entraron 50 mil pesos por salario, pero me gasté 30 mil pesos en el almuerzo. Lo bueno es que me regalaron 100 mil pesos.",
    "Me entraron 50 mil por salario pero me gasté 30 mil en el almuerzo y me regalaron 100 mil.",
    "Recibí 50.000 de sueldo. Pagué 30.000 por el almuerzo. Además, me dieron 100.000 de regalo.",
    "Cobré cincuenta mil, gasté treinta mil en comida y recibí cien mil de regalo.",
    "I received 50,000 from my salary, spent 30,000 on lunch, and received a 100,000 gift.",
  ])("asocia tres anclas e importes sin reutilizarlos: %s", (text) => {
    const analysis = analyzeFinancialMovements(text, "ARS", now);
    expect(analysis.detectedAmountCount).toBe(3);
    expect(analysis.unassociatedAmountCount).toBe(0);
    expect(analysis.drafts).toMatchObject([
      {
        type: "income",
        amountMinor: 5_000_000,
        categoryName: "salary",
        classification: "fixed",
        description: "salary",
      },
      {
        type: "expense",
        amountMinor: 3_000_000,
        categoryName: "food",
        classification: "fixed",
      },
      {
        type: "income",
        amountMinor: 10_000_000,
        categoryName: "gift",
        classification: "occasional",
        description: "giftReceived",
      },
    ]);
    expect(
      analysis.drafts.reduce(
        (balance, draft) =>
          balance +
          (draft.type === "income" ? 1 : -1) * (draft.amountMinor ?? 0),
        0,
      ),
    ).toBe(12_000_000);
  });

  it("conserva cuatro o más movimientos en orden", () => {
    const drafts = parseFinancialMovements(
      "Cobré 10 mil, pagué 2 mil, me regalaron 5 mil y compré comida por 3 mil",
      "ARS",
      now,
    );
    expect(drafts.map(({ type, amountMinor }) => [type, amountMinor])).toEqual([
      ["income", 1_000_000],
      ["expense", 200_000],
      ["income", 500_000],
      ["expense", 300_000],
    ]);
  });

  it("advierte importes claros que no tienen un ancla financiera", () => {
    const analysis = analyzeFinancialMovements(
      "Gasté 10 mil en comida y además 20 mil en otra cosa",
      "ARS",
      now,
    );
    expect(analysis.drafts).toHaveLength(1);
    expect(analysis.detectedAmountCount).toBe(2);
    expect(analysis.unassociatedAmountCount).toBe(1);
  });

  it.each([
    ["Gasté 1 mil pesos", 1],
    ["Gasté 1 mil y recibí 2 mil", 2],
    [
      "Me entraron 50 mil pesos por salario, me gasté 30 mil pesos en el almuerzo y me regalaron 100 mil pesos.",
      3,
    ],
  ])("devuelve una colección dinámica de %i movimientos", (text, count) => {
    expect(parseFinancialMovements(String(text), "ARS", now)).toHaveLength(
      Number(count),
    );
  });

  it("procesa cinco movimientos completos en orden", () => {
    const drafts = parseFinancialMovements(
      "Cobré 500 mil pesos de sueldo, gasté 20 mil en combustible, pagué 15 mil en comida, recibí 30 mil por una venta y gasté 5 mil en café.",
      "ARS",
      now,
    );
    expect(drafts.map(({ type, amountMinor }) => [type, amountMinor])).toEqual([
      ["income", 50_000_000],
      ["expense", 2_000_000],
      ["expense", 1_500_000],
      ["income", 3_000_000],
      ["expense", 500_000],
    ]);
    expect(new Set(drafts.map((draft) => draft.draftId)).size).toBe(5);
  });

  it("procesa diez movimientos sin sobrescribir ni truncar", () => {
    const text = [
      "Recibí 10 mil de salario",
      "gasté 1 mil en comida",
      "me regalaron 2 mil",
      "pagué 3 mil en combustible",
      "vendí algo por 4 mil",
      "compré café por 5 mil",
      "me depositaron 6 mil",
      "aboné 7 mil en comida",
      "gané 8 mil",
      "desembolsé 9 mil en ropa",
    ].join("; ");
    const analysis = analyzeFinancialMovements(text, "ARS", now);
    expect(analysis.detectedAnchorCount).toBe(10);
    expect(analysis.detectedAmountCount).toBe(10);
    expect(analysis.unassociatedAmountCount).toBe(0);
    expect(analysis.drafts).toHaveLength(10);
    expect(new Set(analysis.drafts.map((draft) => draft.draftId)).size).toBe(10);
    expect(
      analysis.drafts.reduce(
        (balance, draft) =>
          balance +
          (draft.type === "income" ? 1 : -1) * (draft.amountMinor ?? 0),
        0,
      ),
    ).toBe(500_000);
  });
});
