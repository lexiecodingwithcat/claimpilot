import Decimal from "decimal.js";
const PLAIN_DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

export function roundMoney(input: string): string {
  const amount = input.trim();
  if (!PLAIN_DECIMAL.test(amount)) {
    throw new Error(`Invalid number: ${input}`);
  }
  return new Decimal(amount).toFixed(2, Decimal.ROUND_HALF_UP);
}
