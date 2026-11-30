# Motion recipes

All of these follow spec 10.3: transform and opacity only, 150–300 ms, movement behind `motion-safe:`.
Tokens: `ease-snappy` (strong ease-out, `cubic-bezier(0.23,1,0.32,1)`: it answers at once) /
`ease-move` (on-screen slide) / `ease-pop` (small overshoot) / `ease-exit` utilities,
`--duration-fast|medium|slow` (150/220/300 ms) and `--easing-out|in|move` CSS variables, in
`src/app/globals.css`. Do not use a curve that starts flat (`cubic-bezier(0.2,0,…)`) for press or
enter: the first 40 ms barely move and a quick tap ends before anything shows.

## Press feedback (anything tappable)
```tsx
className="transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-[0.97]"
```
Asymmetric on purpose: the duration in effect is the one of the state being entered, so the press
settles in 100 ms and the release springs back in 200 ms. `scale-95` for chips, `scale-90` for small
round buttons, `scale-[0.94]` for bottom bar tabs, `scale-[0.99]` for whole cards and rows.
List `transition-[scale]` explicitly: `transition-all` would also animate colors and shadows.
Mobile browsers' grey tap rectangle is off globally (`-webkit-tap-highlight-color` on `html`).

## Hover and press tint (state layer)
`STATE_LAYER` (`ui/state-layer.ts`) is a `::before` between the control's background and its text that
fades its opacity (8 % hover, 14 % press), so colors never snap and nothing but opacity animates. Add
it with `cn(…, STATE_LAYER)` and pick the tint with `before:bg-*` in the variant: `before:bg-black` on
orange, `before:bg-white` on dark, `before:bg-foreground` on white. Keep one `before:bg-*` per state
(`cn` does not merge classes; use a variant such as `aria-[current=page]:before:bg-white` to switch).
Already in `Button*`, `IconButton`/`IconLink`, `ChipLink` and `ChipButton`.

## Hover lift (cards that are links)
```tsx
className="transition-[translate,scale] duration-200 ease-snappy motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99]"
```
Already built into `CardLink`. A trailing chevron can nudge with
`motion-safe:group-hover:translate-x-0.5` (parent has `group`).

## Something appears (notice, error, result)
```tsx
className="motion-safe:animate-rise"   // 220 ms fade + 8 px rise, defined in @theme
```
With reduced motion it simply appears. Errors under fields (`ERROR_CLASS`) and `Notice` already do this.

## A value changes in place (a count, a status line)
Re-key the element so it mounts again, and let `@starting-style` (Tailwind `starting:`) animate it in:
```tsx
<span key={value} className="inline-block transition-[opacity,translate] duration-150 ease-snappy starting:opacity-0 motion-safe:starting:translate-y-1">
  {value}
</span>
```
Used by `Stepper`, `RideControls` and `AvailabilityControl`. Keep the live region (`<output>`,
`role="status"`) on a parent that is *not* re-keyed, or screen readers may miss the update.

## Show / hide without unmounting (`hidden`, `display: none`)
CSS, so the exit can animate:
```css
.thing { transition: opacity 220ms var(--easing-out), translate 220ms var(--easing-out), display 220ms; transition-behavior: allow-discrete; }
@starting-style { .thing { opacity: 0; translate: 0 8px; } }
.thing[hidden] { display: none; opacity: 0; translate: 0 8px; }
```
Put `translate` only under `prefers-reduced-motion: no-preference`. Firefox does not run the `display`
transition, so the exit is instant there; that is acceptable unless it hides something important.

## Overlays
Use `ui/dialog` (`Dialog`, `Sheet`, `dialogStyles` + `useDialogBehavior`). The CSS (`.ui-dialog` in
globals.css) animates opacity plus scale (center) or translate (sheet), keeps the dialog in the top layer
while it leaves (`overlay` + `allow-discrete`) and, where that is unsupported (Safari, Firefox), closes
through `[data-closing]` after the animations finish. Never call `dialog.close()` directly: call the
controls' `close()` so the exit runs.

## Moving indicator between options
`SegmentedControl` tethers a pseudo-element to the checked option with anchor positioning
(`--segment-anchor`, one per instance from `useId`), transitions its `inset`, and falls back to a static
highlight with `@supports not (position-anchor: …)`. Reuse the component instead of rebuilding it.
This cannot follow a navigation; for options that are links, the state lives in `aria-current`.

The bottom bar (`BottomNavigation`, `components/bottom-navigation.tsx`) does follow navigations: the
tapped tab gets `aria-current` at once (`useOptimistic` + `onNavigate`), and `NavIndicator`, rendered
only inside the committed active link, is a shared `<ViewTransition name="nav-indicator">` that slides
to the new tab (260 ms, `--easing-move`). The bar itself is `view-transition-name: app-nav`, frozen
above the page so the changing content never paints over it. The filled icon pops in with
`@starting-style` when it stops being `display: none`.

## Lists that gain or lose items, route changes
React `<ViewTransition>`: `enter="appear" exit="disappear"` on list items (see `available-now.tsx`) and
on Suspense content/skeleton pairs (see `[town]/page.tsx`); `PageTransition` in each page with
`transitionTypes={NAV_FORWARD|NAV_BACK}` on hierarchical links (directional slide) and `NAV_LATERAL`
on links between sections (fade-through: the old page leaves in 100 ms, the new one rises in). The
bottom bar already sets `NAV_LATERAL`. The CSS for those classes is in globals.css. Load the
`vercel-react-view-transitions` skill before adding new ones.

## Scroll-in
`<Reveal>` wraps content that should rise into place as it enters the viewport
(`animation-timeline: view()`). No JavaScript, no effect without support or with reduced motion.
Only below the fold: content visible on load must not wait for an animation.

## Loading
`Skeleton` pulses (`motion-safe:animate-pulse`, opacity). `Spinner` spins only with motion allowed and
stays a static ring otherwise; prefer `Button loading`.
