import { describe, expect, it } from "vitest";
import { formatCents, group, roundEach, split, toCents } from "./money";

const sum = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);

describe("split keeps the Rattle contract", () => {
  it("holds count, adds_up and fair for many inputs", () => {
    for (let total = 0n; total < 400n; total += 7n) {
      for (let people = 1n; people < 40n; people++) {
        const shares = split(total, people);
        expect(BigInt(shares.length)).toBe(people); // count
        expect(sum(shares)).toBe(total); // adds_up
        const base = total / people;
        for (const s of shares) expect(s === base || s === base + 1n).toBe(true); // fair
      }
    }
  });

  it("splits $100 between 3 as 33.34, 33.33, 33.33", () => {
    expect(split(10000n, 3n)).toEqual([3334n, 3333n, 3333n]);
  });

  it("rejects zero people, as the contract's requires clause does", () => {
    expect(() => split(100n, 0n)).toThrow(RangeError);
  });
});

describe("money helpers", () => {
  it("parses and formats", () => {
    expect(toCents("1,234.5")).toBe(123450n);
    expect(toCents("0.001")).toBeNull();
    expect(toCents("abc")).toBeNull();
    expect(formatCents(123450n, "£")).toBe("£1,234.50");
    expect(formatCents(-1n, "$")).toBe("-$0.01");
  });

  it("shows that rounding each share loses a cent on $100 / 3", () => {
    expect(roundEach(10000n, 3n)).toEqual({ each: 3333n, collected: 9999n });
  });

  it("groups equal shares", () => {
    expect(group([3334n, 3333n, 3333n])).toEqual([[3334n, 1], [3333n, 2]]);
  });
});
