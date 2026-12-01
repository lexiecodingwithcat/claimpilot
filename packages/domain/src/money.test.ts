import { describe, expect, it } from "vitest";
import { roundMoney } from "./money";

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
