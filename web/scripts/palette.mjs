// Builds PennyProof's colour tokens and checks every text/background pair.
// Method: the color-expert skill (meodai, CC BY 4.0), see .claude/skills/color-expert.
// Reference ramps are made in OKLCH; semantic tokens point at ramp steps;
// each pair a component draws is checked for WCAG 2 contrast in light and dark.
// Run: node scripts/palette.mjs        prints a contrast report; exits 1 if a pair fails
//      node scripts/palette.mjs --css  prints the tokens for src/index.css
import { clampChroma, formatCss, wcagContrast } from "culori";

const ok = (l, c, h) => clampChroma({ mode: "oklch", l, c, h }, "oklch");
const css = (c) => formatCss(c).replace(/(\d\.\d{3})\d+/g, "$1");

// Character first: an accountant's ledger. Warm paper neutrals with a faint
// yellow tint, near-black ink, and red ink as the one accent (the 10%), kept
// for the extra cents and for money that goes missing.
const paper = (l, c = 0.006) => ok(l, c, 75);
const ink = { light: ok(0.5, 0.17, 27), dark: ok(0.72, 0.14, 27) };

const themes = {
  light: {
    background: paper(0.99, 0.004), foreground: paper(0.21, 0.008),
    card: paper(0.965), muted: paper(0.95), "muted-foreground": paper(0.47, 0.01),
    border: paper(0.87), input: paper(0.82), popover: paper(0.99, 0.004),
    primary: paper(0.21, 0.008), "primary-foreground": paper(0.99, 0.004),
    accent: paper(0.94), "accent-foreground": paper(0.21, 0.008),
    ink: ink.light, rule: paper(0.21, 0.008),
  },
  dark: {
    background: paper(0.18, 0.005), foreground: paper(0.93, 0.008),
    card: paper(0.22), muted: paper(0.24), "muted-foreground": paper(0.71, 0.01),
    border: paper(0.32), input: paper(0.36), popover: paper(0.21),
    primary: paper(0.93, 0.008), "primary-foreground": paper(0.18, 0.005),
    accent: paper(0.27), "accent-foreground": paper(0.93, 0.008),
    ink: ink.dark, rule: paper(0.93, 0.008),
  },
};

// [text, background, minimum ratio]
const pairs = [
  ["foreground", "background", 7], ["foreground", "card", 7], ["muted-foreground", "background", 4.5],
  ["muted-foreground", "card", 4.5], ["primary-foreground", "primary", 7], ["accent-foreground", "accent", 7],
  ["ink", "background", 4.5], ["ink", "card", 4.5], ["rule", "background", 7],
  ["border", "background", 1.2], ["input", "background", 1.4],
];

if (process.argv.includes("--css")) {
  for (const k of Object.keys(themes.light)) console.log(`  --${k}: light-dark(${css(themes.light[k])}, ${css(themes.dark[k])});`);
  process.exit(0);
}

let failed = 0;
for (const [name, t] of Object.entries(themes)) {
  console.log(`/* ${name} */`);
  for (const [k, v] of Object.entries(t)) console.log(`  --${k}: ${css(v)};`);
  for (const [fg, bg, min] of pairs) {
    const r = wcagContrast(t[fg], t[bg]);
    if (r < min) failed++;
    console.log(`  /* ${fg} on ${bg}: ${r.toFixed(2)} (min ${min}) ${r < min ? "FAIL" : "ok"} */`);
  }
}
process.exit(failed ? 1 : 0);
