import { describe, expect, it } from 'vitest';
import { parseFinancialMovements, parseFinancialSpeech } from './financeVoice';

const now = new Date('2026-07-28T12:00:00');

describe('registro financiero local por voz', () => {
  it('interpreta un gasto variable con fecha relativa', () => {
    expect(parseFinancialSpeech('Gasté 8.500 pesos en una cena con mis amigos anoche.', 'USD', now)).toMatchObject({
      type: 'expense', classification: 'variable', amountMinor: 850000, currency: 'ARS',
      date: '2026-07-27', categoryName: 'Ocio', description: 'Cena con amigos'
    });
  });

  it('separa un gasto y un ingreso sin dividir comida y bebida', () => {
    const movements = parseFinancialMovements(
        'Gasté 10.000 pesos en comida y me entraron 100.000 pesos por el sueldo.',
        'ARS',
        now,
      );
    expect(movements).toMatchObject([
      { type: 'expense', amountMinor: 1000000, classification: 'fixed' },
      { type: 'income', amountMinor: 10000000, classification: 'fixed' },
    ]);
    expect(
      movements.reduce(
        (balance, item) =>
          balance + (item.type === 'income' ? 1 : -1) * (item.amountMinor ?? 0),
        0,
      ),
    ).toBe(9000000);
    expect(
      parseFinancialMovements('Gasté 20.000 pesos en comida y bebida.', 'ARS', now),
    ).toHaveLength(1);
  });

  it('distingue un gasto hormiga', () => {
    expect(parseFinancialSpeech('Pagué 2.000 pesos por un café y una medialuna.', 'ARS', now)).toMatchObject({
      type: 'expense', classification: 'smallExpense', amountMinor: 200000,
      categoryName: 'Alimentación', description: 'Café y medialuna'
    });
  });

  it('distingue ingresos fijos y eventuales', () => {
    expect(parseFinancialSpeech('Me depositaron 750.000 pesos del sueldo de julio.', 'ARS', now)).toMatchObject({
      type: 'income', classification: 'fixed', amountMinor: 75000000, categoryName: 'Sueldo', description: 'Sueldo de julio'
    });
    expect(parseFinancialSpeech('Vendí mi bicicleta por 300.000 pesos.', 'ARS', now)).toMatchObject({
      type: 'income', classification: 'occasional', amountMinor: 30000000, categoryName: 'Venta', description: 'Venta de bicicleta'
    });
  });

  it('usa moneda predeterminada y deja importe ausente sin inventarlo', () => {
    expect(parseFinancialSpeech('Compré ropa', 'EUR', now)).toMatchObject({
      type: 'expense', currency: 'EUR', amountMinor: undefined, dateWasDefaulted: true
    });
  });
});
