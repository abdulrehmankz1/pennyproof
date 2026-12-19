import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Minus, Moon, Plus, Sun, TriangleAlert } from "lucide-react";
import source from "../../split/src/lib.rt?raw";
import { Ledger, type Line } from "@/components/ledger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCents, group, roundEach, split, toCents } from "@/lib/money";

const CURRENCIES = [
  { code: "USD", symbol: "$" },
  { code: "GBP", symbol: "£" },
  { code: "EUR", symbol: "€" },
  { code: "CAD", symbol: "$" },
  { code: "AUD", symbol: "$" },
] as const;

const EXAMPLES = [
  { title: "Dinner for 3", bill: "100.00", people: 3 },
  { title: "Rent for 7", bill: "4500.00", people: 7 },
  { title: "Tip for 6", bill: "25.00", people: 6 },
  { title: "One cent for 4", bill: "0.01", people: 4 },
] as const;

const MAX_PEOPLE = 100_000;
const SHOWN = 50;
// The function as it appears in split/src/lib.rt, from its attributes down.
const CONTRACT = source.slice(source.indexOf("#[total]")).trim();

type Hot = { snapshot(f: () => unknown): void; ready(f: (d: Record<string, unknown>) => void): void };
const hot = (globalThis as { claude?: { hot?: Hot } }).claude?.hot;

function ThemeToggle() {
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const label = dark ? "Use light theme" : "Use dark theme";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const label = state === "done" ? "Copied" : state === "failed" ? "Select and copy" : "Copy";
  return (
    <Button
      variant="outline"
      size="sm"
      className="absolute top-2 right-2 bg-background font-mono text-[13px] font-normal"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("done");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 1500);
      }}
    >
      {state === "done" ? <Check /> : <Copy />}
      {label}
    </Button>
  );
}

export function App() {
  const [bill, setBill] = useState("100.00");
  const [currency, setCurrency] = useState<string>("USD");
  const [people, setPeople] = useState("3");
  const [example, setExample] = useState<string>("");

  // Keep the inputs when the page reloads in Claude.
  useEffect(() => {
    hot?.ready((d) => {
      if (typeof d.bill === "string") setBill(d.bill);
      if (typeof d.currency === "string") setCurrency(d.currency);
      if (typeof d.people === "string") setPeople(d.people);
    });
  }, []);
  useEffect(() => {
    hot?.snapshot(() => ({ bill, currency, people }));
  }, [bill, currency, people]);

  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? "$";
  const show = useCallback((c: bigint) => formatCents(c, symbol), [symbol]);
  const total = toCents(bill);
  const n = Number(people);
  const valid = total !== null && Number.isInteger(n) && n >= 1 && n <= MAX_PEOPLE;

  const result = useMemo(() => {
    if (!valid) return null;
    const p = BigInt(n);
    const shares = split(total, p);
    const base = total / p;
    return { shares, base, sum: shares.reduce((a, b) => a + b, 0n), naive: roundEach(total, p) };
  }, [valid, total, n]);

  const lines: Line[] =
    result?.shares.slice(0, SHOWN).map((s, i) => ({ key: String(i), who: `Person ${i + 1}`, amount: show(s), plus: s > result.base })) ?? [];

  const step = (d: number) => setPeople(String(Math.min(MAX_PEOPLE, Math.max(1, (Number.isInteger(n) ? n : 1) + d))));

  return (
    <TooltipProvider delayDuration={300}>
      <header className="flex min-h-12 items-center justify-between gap-4 border-b px-[max(16px,4vw)]">
        <b className="font-mono text-[15px] font-medium">pennyproof</b>
        <div className="flex items-center gap-3">
          <a className="inline-flex items-center gap-0.5 text-sm text-muted-foreground hover:text-foreground" href="https://github.com/anthropics/rattle">
            Built with Rattle
            <ArrowUpRight aria-hidden className="size-3.5" />
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-[max(16px,4vw)]">
        <section className="grid items-start gap-8 py-10 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:gap-12">
          <div>
            <h1 className="mb-2 text-[34px]">Split a bill</h1>
            <p className="max-w-[66ch] text-muted-foreground">
              The shares always add up to the bill. When it doesn't divide evenly, the first few people pay one cent more.
            </p>
            <form className="mt-6 grid gap-4" onSubmit={(e) => e.preventDefault()}>
              <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-3">
                <div>
                  <label htmlFor="bill" className="label">
                    Bill
                  </label>
                  <Input
                    id="bill"
                    inputMode="decimal"
                    autoComplete="off"
                    className="h-[42px] bg-background font-mono text-base tabular-nums md:text-base"
                    value={bill}
                    aria-invalid={total === null}
                    onChange={(e) => setBill(e.target.value)}
                  />
                </div>
                <div>
                  <span id="currency-label" className="label">
                    Currency
                  </span>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger aria-labelledby="currency-label" className="w-full bg-background font-mono data-[size=default]:h-[42px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c.code} value={c.code} className="font-mono">
                          {c.code} {c.symbol}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label htmlFor="people" className="label">
                  People
                </label>
                <div className="flex">
                  <Button type="button" variant="outline" className="h-[42px] w-11 rounded-r-none" aria-label="One person fewer" disabled={n <= 1} onClick={() => step(-1)}>
                    <Minus />
                  </Button>
                  <Input
                    id="people"
                    inputMode="numeric"
                    autoComplete="off"
                    className="-mx-px h-[42px] rounded-none bg-background text-center font-mono text-base tabular-nums md:text-base"
                    value={people}
                    aria-invalid={!valid && total !== null}
                    onChange={(e) => setPeople(e.target.value.replace(/[^\d]/g, ""))}
                  />
                  <Button type="button" variant="outline" className="h-[42px] w-11 rounded-l-none" aria-label="One more person" disabled={n >= MAX_PEOPLE} onClick={() => step(1)}>
                    <Plus />
                  </Button>
                </div>
              </div>
              <div>
                <span id="example-label" className="label">
                  Load an example
                </span>
                <Select
                  value={example}
                  onValueChange={(title) => {
                    const x = EXAMPLES.find((e) => e.title === title);
                    if (!x) return;
                    setExample(title);
                    setBill(x.bill);
                    setPeople(String(x.people));
                  }}
                >
                  <SelectTrigger aria-labelledby="example-label" className="w-full bg-background data-[size=default]:h-[42px]">
                    <SelectValue placeholder="Choose…" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {EXAMPLES.map((x) => (
                      <SelectItem key={x.title} value={x.title}>
                        {x.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </form>
          </div>

          <Ledger
            title="Shares"
            aside={valid ? `${n.toLocaleString("en")} ${n === 1 ? "person" : "people"}` : undefined}
            lines={lines}
            more={valid && n > SHOWN ? `and ${(n - SHOWN).toLocaleString("en")} more` : undefined}
            total={result?.sum}
            totalLabel="Total of shares"
            format={show}
            bad={!result || result.sum !== total}
            check={
              !result ? (
                <>
                  <TriangleAlert aria-hidden className="size-4" />
                  Enter a bill with at most two decimals, and 1 to 100,000 people.
                </>
              ) : result.sum === total ? (
                <>
                  <Check aria-hidden className="size-4" />
                  Matches the bill of {show(total!)}.
                </>
              ) : (
                `Off by ${show(result.sum - total!)}.`
              )
            }
          />
        </section>

        <section className="border-t py-10">
          <h2 className="mb-2 text-[26px]">Rounding each share loses money</h2>
          <p className="max-w-[66ch]">Divide the bill, round every share to the cent, and the shares rarely add back up to the bill.</p>
          {result && (
            <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
              <Ledger
                title="Round each share"
                lines={[{ key: "n", who: `${n} × ${show(result.naive.each)}`, amount: show(result.naive.collected) }]}
                total={result.naive.collected}
                totalLabel="Collected"
                format={show}
                bad={result.naive.collected !== total}
                check={(() => {
                  const off = result.naive.collected - total!;
                  if (off === 0n) return "Matches the bill this time.";
                  return `${off < 0n ? "Short" : "Over"} by ${show(off < 0n ? -off : off)}.`;
                })()}
              />
              <Ledger
                title="PennyProof"
                lines={group(result.shares).map(([s, k]) => ({ key: String(s), who: `${k} × ${show(s)}`, amount: show(s * BigInt(k)) }))}
                total={result.sum}
                totalLabel="Collected"
                format={show}
                check={
                  <>
                    <Check aria-hidden className="size-4" />
                    Matches the bill.
                  </>
                }
              />
            </div>
          )}
        </section>

        <section className="border-t py-10">
          <h2 className="mb-2 text-[26px]">The contract</h2>
          <p className="max-w-[66ch]">
            The splitter is a function in{" "}
            <a className="underline underline-offset-2" href="https://github.com/anthropics/rattle">
              Rattle
            </a>
            , Anthropic's research language for code with machine-checked proofs. Its contract states three facts: one
            share per person, shares that add up to the total, and shares within one cent of each other. The compiler
            accepts the function only if its proofs check. This page runs the same steps in TypeScript.
          </p>
          <div className="relative mt-5">
            <pre tabIndex={0} className="overflow-x-auto rounded-sm border bg-card p-4 font-mono text-[13.5px] leading-relaxed">
              {CONTRACT}
            </pre>
            <CopyButton text={CONTRACT} />
          </div>
        </section>
      </main>

      <footer className="border-t">
        <p className="mx-auto max-w-[1120px] px-[max(16px,4vw)] pt-5 pb-8 text-sm text-muted-foreground">
          Rattle is a research preview from Anthropic and is not security audited.
        </p>
      </footer>
    </TooltipProvider>
  );
}
