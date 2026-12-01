import Decimal from "decimal.js";

// Plain decimals only: no NaN, Infinity, hex or exponent notation.
const PLAIN_DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/** Any plain decimal string, e.g. an FX result with many decimals. */
function parseAmount(input: string): Decimal {
  const trimmed = input.trim();
  if (!PLAIN_DECIMAL.test(trimmed)) {
    throw new Error(`Invalid number: ${input}`);
  }
  return new Decimal(trimmed);
}

/** An already-rounded money amount: at most 2 decimal places. */
function parseMoney(input: string): Decimal {
  const amount = parseAmount(input);
  if (amount.decimalPlaces() > 2) {
    throw new Error(`Invalid money amount: ${input} has more than 2 decimal places`);
  }
  return amount;
}

export function roundMoney(input: string): string {
  return parseAmount(input).toFixed(2, Decimal.ROUND_HALF_UP);
}

/** Rule M5: the total is the sum of already-rounded amounts. */
export function sumMoney(amounts: string[]): string {
  const total = amounts.reduce((sum, amount) => sum.plus(parseMoney(amount)), new Decimal(0));
  // Inputs have at most 2 decimals, so the sum is exact and nothing is rounded here.
  return total.toFixed(2, Decimal.ROUND_HALF_UP);
}
