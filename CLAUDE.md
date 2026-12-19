# PennyProof

A bill splitter whose Rattle function proves the shares add up. `split/` and
`cli/` are Rattle (built with Bazel); `web/` is the demo page.

## Checks

- Rattle: `bazel build //split //cli:pennyproof` (needs the Rattle compiler, see README).
- Web, in `web/`: `npm test`, `npm run build`.

## UI work

- Follow `DESIGN.md`. It is the source of truth for type, colour, shape and motion.
- Use the skills in `.claude/skills/`: `frontend-design-deslop` for layout and style,
  `color-expert` and `color-palette` for colour.
- Use the shadcn/ui components in `web/src/components/ui/` and lucide icons. No bare
  form controls.
- Change colours only in `web/scripts/palette.mjs`, then paste `npm run palette -- --css`
  into `web/src/index.css` and run `npm run palette` to recheck contrast.
- The page must follow the same steps as `split/src/lib.rt`; `web/src/lib/money.test.ts`
  checks the contract on many inputs.
