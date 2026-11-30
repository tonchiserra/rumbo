---
name: rumbo-ui-components
description: Build, change or reuse UI components in the Rumbo app (Next.js + Tailwind 4) with its UI kit in src/components/ui — buttons, cards, badges, chips, list rows, fields, switch, segmented control, stepper, dialogs and sheets, notices, empty and error states, skeletons, avatars, prices, icons and motion. Use it every time you are about to write JSX or Tailwind classes for anything the user sees in this repo — a new page, section, card, form, modal, list, badge, empty state or loading state, a restyle, a "make it look like X", adding an animation or transition, or reviewing UI code — even if the request never says "component" or "UI kit". Check it before writing new markup so existing pieces get reused instead of reinvented.
---

# Rumbo UI components

Rumbo has its own small UI kit in `src/components/ui/`. Every screen is built from it so the app looks and
moves the same everywhere, keeps its accessibility guarantees (contrast, touch targets, focus) and passes
the axe checks that run in CI. Writing a fresh `<button className="rounded-full bg-accent …">` works
today but forks the design: the next restyle, motion fix or contrast fix then misses that copy.

So the job is, in order: **find → reuse or compose → only then create**, and keep `/ui-kit` showing the truth.

## 1. Find what already exists

Run the listing script from the repo root. It reads the files on disk, so it is always current:

```sh
node .claude/skills/rumbo-ui-components/scripts/list-ui.mjs
```

Then read `references/catalog.md` for each piece's props and a usage example, and open the source file of
any primitive you are about to use (they are short and their doc comments explain the intent).

Domain components live one level up in `src/components/` (`driver-card`, `shared-ride-card`, `fare-list`,
`contact-buttons`, `driver-filters`, `available-now`…). Check those too: "a card for a driver" already exists.

The live gallery is `/ui-kit` (`src/app/ui-kit/page.tsx`, interactive parts in `demos.tsx`).

## 2. Reuse or compose

Prefer, from best to worst:

1. **Use a primitive or domain component as is** (`<Button variant="soft" icon="plus">`).
2. **Compose primitives** into the new thing: a ride summary is `Card` + `Badge` + `Price` + `ButtonAnchor`.
3. **Extend a primitive** with a new variant/prop when the need is general (a new Badge tone), and update
   its doc comment, the catalog and `/ui-kit`.
4. **Create a new component** (section 3) only when nothing above fits.

Never copy a primitive's class string into a page. If you need its look on an element it does not render,
use the exported style helper (`buttonStyles`, `cardStyles`, `CONTROL_CLASS`, `dialogStyles`): one source.

`className` on primitives is for **layout** (`flex-1`, `self-start`, margins, grid placement), not for
re-skinning. If you are overriding colors or radius, you want a variant instead.

## 3. Creating a new component

Where it goes:
- **Generic, no domain words** (could live in any app): `src/components/ui/<kebab-name>.tsx`.
- **Knows about drivers, rides, fares, shifts…**: `src/components/<kebab-name>.tsx`, built from `ui/` pieces.
- **Used by one route only**: next to that route (`src/app/panel/viajes/…`).

How it is written (the existing files are the model, copy their shape):
- **English code, Spanish UI.** Identifiers, comments and file names in English; every visible string and
  `aria-label` in rioplatense Spanish. Domain names follow `docs/glossary.md` (driver = conductor, duty
  shift = guardia…). Do not invent translations.
- **Server Component by default.** Add `'use client'` only for state, effects, refs or event handlers,
  and keep that client part as small as possible (the page stays a Server Component and imports it).
- **One element, one job.** A real `<button>` for actions (default `type="button"`), Next `<Link>` for
  in-app navigation, `<a>` for `tel:`/WhatsApp/external. The kit already splits these (`Button`,
  `ButtonLink`, `ButtonAnchor`; `IconButton`, `IconLink`; `Chip`, `ChipLink`, `ChipButton`). Never put
  `onClick` on a `div`.
- **Typed, small API.** Props as an inline object type or a named `type`; variants as string unions
  mapped through a `Record<Variant, string>`; sensible defaults; spread the rest of the native props
  (`...props`) onto the root element so `id`, `aria-*`, `data-*` and handlers pass through.
- **Classes**: merge with `cn()` from `ui/cn.ts`. Use the theme tokens (below), never raw hex values.
- **Accessible by construction.** Icon-only controls require a `label` prop that becomes `aria-label`.
  Ids from `useId()` (never hard-coded) for `aria-labelledby`/`describedby`. Keep the 44 px touch target
  (`h-11`/`size-11` minimum). Status that is shown by color also needs text.
- **Doc comment** on each export: what it is for and when to pick it over its neighbours. The listing
  script prints the first line, so make that line count.
- **Show it in `/ui-kit`**: add an example to the matching section of `src/app/ui-kit/page.tsx` (or to
  `demos.tsx` if it needs state). Add it to `references/catalog.md` too.

## 4. Design tokens (src/app/globals.css)

There is a light and a dark theme (`<html data-theme="dark">`, chosen in Ajustes, by default the
device setting). The tokens below change value in dark, so a screen built only from tokens works in
both. The few raw Tailwind colors (status tints like `bg-green-50 text-green-800`) need a `dark:` pair
(`dark:bg-green-950 dark:text-green-300`). Text on a `bg-foreground` fill is `text-surface`, never
`text-white` (in dark the fill is light). Check new screens once in each theme.

| Use | Token / utility |
|---|---|
| Page background | `bg-background` (#f2f2f5; dark #0d0d10) |
| Cards, bars, sheets | `bg-surface` (white) + `shadow-row` (rows) or `shadow-card` (cards) — never borders |
| Text / secondary text | `text-foreground` / `text-muted` |
| Dividers | `divide-line`, `border-line` |
| Fills with white text | `bg-accent` (4.7:1 with white) |
| Orange text and links | `text-accent-ink` (≥4.5:1 on white and on the background) |
| Soft orange backgrounds | `bg-accent-soft` |
| Decoration only | `brand` (#fa4a0c, the kit's pure orange: 3.5:1, so never text or behind text) |
| Headings, prices | `font-display` (Rubik) — h1–h3 get it automatically |
| Radius | `rounded-full` buttons/chips, `rounded-2xl` rows/fields, `rounded-3xl` cards, `rounded-[2rem]` dialogs |

Links inside a sentence keep `underline` (axe rule *link-in-text-block*); standalone links are
`font-semibold text-accent-ink` without underline.

Icons: `<Icon name="…" />` from `src/components/icon.tsx` (coolicons, MIT). Need one that is not there?
Copy the single `d` path of `icons/svg/line/round/<name>.svg` **and** `icons/svg/fill/round/<name>.svg`
from github.com/krystonschwarze/coolicons into `LINE_PATHS` and `FILL_PATHS` (camelCase key). Check the
SVG is one `<path>` without `fill-rule`; otherwise adapt the component. No emoji, no other icon set.

## 5. Motion

The rules come from the spec (section 10) and are not negotiable, because they keep animation cheap,
consistent and safe for people who ask for less motion:

- Animate **only transform and opacity** (`scale`, `translate`, `opacity`), **150–300 ms**, with
  `ease-snappy` (enter and press, a strong ease-out `cubic-bezier(0.23,1,0.32,1)`), `ease-move`
  (sliding across the screen), `ease-pop` (small overshoot) or `ease-exit`. No animated colors,
  shadows, sizes: a hover or press tint is the `STATE_LAYER` from `ui/state-layer.ts`, an opacity fade.
- Every movement or scale goes behind **`motion-safe:`** (or inside
  `@media (prefers-reduced-motion: no-preference)`); with reduced motion only a short fade remains.
  There is deliberately no global "kill all animations" rule, so this is on each component.
- Interactive elements give **press feedback**, asymmetric (settles in 100 ms, springs back in 200 ms):
  `transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.97]`
  (buttons), `scale-95` (chips), `scale-90` (round icon buttons). Buttons, icon buttons and chips also
  carry the state layer.
- Things that **appear** rise in: `motion-safe:animate-rise`, or `starting:opacity-0
  motion-safe:starting:translate-y-1` with a `transition-[opacity,translate]` for re-keyed values.
- **Overlays** are native `<dialog>` through `ui/dialog` (`Dialog`, `Sheet`, or `dialogStyles` +
  `useDialogBehavior` for a custom body). They already handle entry, exit (including the Safari and
  Firefox fallback), Esc, the back gesture and tapping outside. Do not hand-roll a modal.
- **Navigation and list changes** use React `<ViewTransition>` (see `page-transition.tsx` and the
  `vercel-react-view-transitions` skill), not CSS on the page.
- Scroll-in reveals: `<Reveal>` (CSS `animation-timeline: view()`), below the fold only.

Recipes for each of these are in `references/motion.md`. After building something animated, the
project's `review-animations` / `improve-animations` skills can audit it.

## 6. Check your work

1. `pnpm typecheck`, `pnpm lint` (the React Compiler rules reject reading `ref.current` in render; pass
   refs by destructuring, as `ui/dialog` does) and `pnpm test`.
2. Look at it on the dev server the user runs on :3000 — never start `pnpm dev`/`next dev` yourself;
   if nothing answers on :3000, ask the user to start it. Check the page and `/ui-kit` at 390 px wide, and
   once with "prefers-reduced-motion: reduce" emulated. Playwright E2E runs only in CI; do not install browsers.
3. If you changed what a primitive renders, grep `e2e/` for its accessible names (`getByRole(... { name })`)
   so CI keeps passing.
