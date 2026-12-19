// Money as whole cents in BigInt, so nothing is ever rounded.

/** Parses "1,234.5" into 123450n. Returns null for anything that is not an amount with at most two decimals. */
export function toCents(text: string): bigint | null {
  const m = text.trim().replace(/,/g, "").match(/^(\d{1,15})(?:\.(\d{0,2}))?$/);
  return m ? BigInt(m[1]) * 100n + BigInt((m[2] ?? "").padEnd(2, "0")) : null;
}

/** Formats cents with a currency symbol: 123450n, "$" gives "$1,234.50". */
export function formatCents(cents: bigint, symbol: string): string {
  const negative = cents < 0n;
  const a = negative ? -cents : cents;
  return `${negative ? "-" : ""}${symbol}${(a / 100n).toLocaleString("en")}.${String(a % 100n).padStart(2, "0")}`;
}

/**
 * The same steps as the Rattle function in split/src/lib.rt: everyone gets
 * total / people, and the first total % people people get one cent more.
 */
export function split(total: bigint, people: bigint): bigint[] {
  if (people < 1n) throw new RangeError("people must be at least 1");
  const base = total / people;
  const extra = total % people;
  const shares: bigint[] = [];
  for (let i = 0n; i < people; i++) shares.push(i < extra ? base + 1n : base);
  return shares;
}

/** What you get by rounding total / people to the nearest cent (half up) and charging everyone that. */
export function roundEach(total: bigint, people: bigint): { each: bigint; collected: bigint } {
  const each = (total * 2n + people) / (2n * people);
  return { each, collected: each * people };
}

/** Groups equal shares: [334, 333, 333] gives [[334, 1], [333, 2]]. */
export function group(shares: bigint[]): [bigint, number][] {
  const counts = new Map<bigint, number>();
  for (const s of shares) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts];
}
