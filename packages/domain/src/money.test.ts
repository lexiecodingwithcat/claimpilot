import { describe, expect, it } from "vitest";
import { roundMoney, sumMoney } from "./money";

describe("Round money function", () => {
  it("rounds half up: 1.005 -> 1.01", () => {
    const money1 = "1.005";
    const result = roundMoney(money1);
    expect(result).toBe("1.01");
  });

  it("rounds half up: 0.335 -> 0.34", () => {
    const money1 = "0.335";
    const result = roundMoney(money1);
    expect(result).toBe("0.34");
  });

  it("pads to two decimals: 2.5 -> 2.50", () => {
    const money1 = "2.5";
    const result = roundMoney(money1);
    expect(result).toBe("2.50");
  });

  it("rounds down below half: 0.224 -> 0.22", () => {
    const money1 = "0.224";
    const result = roundMoney(money1);
    expect(result).toBe("0.22");
  });

  it("pads integers to two decimals: 10 -> 10.00", () => {
    const money1 = "10";
    const result = roundMoney(money1);
    expect(result).toBe("10.00");
  });

  it("rounds negative halves away from zero: -1.005 -> -1.01", () => {
    const money1 = "-1.005";
    const result = roundMoney(money1);
    expect(result).toBe("-1.01");
  });

  it("throws on a non-numeric string", () => {
    expect(() => roundMoney("abc")).toThrow("Invalid number: abc");
  });

  it("throws on a NaN string", () => {
    expect(() => roundMoney("NaN")).toThrow("Invalid number: NaN");
  });
});

describe("Sum money function", () => {
  it("return 0.00 when the array is empty", () => {
    const result = sumMoney([]);
    expect(result).toBe("0.00");
  });
  it("sums already-rounded line amounts: 0.34 × 3 → 1.02 (rule M5)", () => {
    const result = sumMoney(["0.34", "0.34", "0.34"]);
    expect(result).toBe("1.02");
  });

  it("pads the total to two decimals: 1.00 + 2.50 + 3 → 6.50", () => {
    const result = sumMoney(["1.00", "2.50", "3"]);
    expect(result).toBe("6.50");
  });

  it("lets a reversal cancel a posting: 1.00 + -1.00 → 0.00", () => {
    const result = sumMoney(["1.00", "-1.00"]);
    expect(result).toBe("0.00");
  });

  it("rejects an amount with more than 2 decimals instead of rounding it", () => {
    expect(() => sumMoney(["0.355"])).toThrow(
      "Invalid money amount: 0.355 has more than 2 decimal places",
    );
  });

  it("rejects a non-numeric amount", () => {
    expect(() => sumMoney(["1.00", "abc"])).toThrow("Invalid number: abc");
  });
});
