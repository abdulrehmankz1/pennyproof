import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

export type Line = { key: string; who: string; amount: string; plus?: boolean };

/** A total that counts to its new value when it changes. */
function Counting({ cents, format }: { cents: bigint; format: (c: bigint) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(Number(cents));
  useGSAP(
    () => {
      const target = Number(cents);
      const mm = gsap.matchMedia();
      mm.add({ still: "(prefers-reduced-motion: reduce)", moving: "(prefers-reduced-motion: no-preference)" }, (ctx) => {
        const state = { v: shown.current };
        const paint = () => {
          shown.current = state.v;
          if (el.current) el.current.textContent = format(BigInt(Math.round(state.v)));
        };
        if (ctx.conditions?.still || Math.abs(target - state.v) < 1) {
          state.v = target;
          paint();
          return;
        }
        gsap.to(state, { v: target, duration: 0.45, ease: "power2.out", onUpdate: paint, onComplete: () => { state.v = target; paint(); } });
      });
      return () => mm.revert();
    },
    { dependencies: [cents, format] },
  );
  return <span ref={el}>{format(cents)}</span>;
}

export function Ledger({
  title,
  aside,
  lines,
  more,
  total,
  totalLabel,
  format,
  check,
  bad,
  className,
}: {
  title: string;
  aside?: string;
  lines: Line[];
  more?: string;
  total?: bigint;
  totalLabel: string;
  format: (c: bigint) => string;
  check: React.ReactNode;
  bad?: boolean;
  className?: string;
}) {
  const still = useReducedMotion();
  return (
    <div className={cn("ledger", className)}>
      <h3 className="mb-2 flex justify-between gap-3 text-[13px] font-medium text-muted-foreground">
        <span>{title}</span>
        {aside && <span>{aside}</span>}
      </h3>
      <div className="max-h-[440px] overflow-y-auto border-t border-t-rule">
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.div
              key={l.key}
              layout={still ? false : "position"}
              initial={still ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={still ? undefined : { opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.2 }}
              className="flex items-baseline gap-2 py-[5px]"
            >
              <span className="whitespace-nowrap">{l.who}</span>
              <span className="leader" aria-hidden />
              <span className={cn("text-right whitespace-nowrap", l.plus && "text-ink")}>{l.amount}</span>
              <span className="w-[4.5ch] text-right text-[13px] text-ink">
                <AnimatePresence initial={false}>
                  {l.plus && (
                    <motion.span
                      key="plus"
                      initial={still ? false : { opacity: 0, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={still ? undefined : { opacity: 0 }}
                    >
                      +1¢
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
        {more && <p className="py-1.5 text-[13px] text-muted-foreground">{more}</p>}
      </div>
      {total !== undefined && (
        <div className="total-line flex items-baseline gap-2">
          <span className="whitespace-nowrap">{totalLabel}</span>
          <span className="leader" aria-hidden />
          <span className="text-right whitespace-nowrap">
            <Counting cents={total} format={format} />
          </span>
          <span className="w-[4.5ch]" />
        </div>
      )}
      <p role="status" className={cn("mt-3 flex items-center gap-1.5 text-sm", bad ? "text-ink" : "text-foreground")}>
        {check}
      </p>
    </div>
  );
}
