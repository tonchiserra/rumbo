# UI kit catalog

What each piece in `src/components/ui/` is for, its props and a typical use. If this file and the source
disagree, the source wins (run `scripts/list-ui.mjs` and read the file), and update this file.

Contents: Actions · Surfaces · Status · Forms and controls · Overlays · Feedback · Data display ·
Layout · Icons and navigation · Domain components

---

## Actions

### `Button`, `ButtonLink`, `ButtonAnchor` — `ui/button.tsx`
Same look, three elements: `<button>` (actions), Next `<Link>` (in-app navigation), `<a>` (tel:, WhatsApp, external).
- `variant`: `primary` (default, orange) · `dark` · `secondary` (white) · `soft` (light orange) · `ghost` (text only) · `danger`
- `size`: `sm` (h-11) · `md` (h-12, default) · `lg` (h-14, main actions on phones)
- `icon`, `iconEnd`: an `IconName`. `fullWidth`. `Button` also has `loading` (spinner + aria-busy + disabled; pass the pending label as children).
- `buttonStyles({ variant, size, fullWidth, className })` for an element that cannot be one of the three (a file input's `file:` button).
```tsx
<Button onClick={dialog.open} variant="secondary">Cancelar viaje</Button>
<ButtonLink href="/panel/viajes" iconEnd="arrowRight" variant="ghost">Ver mis viajes</ButtonLink>
<ButtonAnchor href={callLink(phone)} icon="phone" variant="dark" size="lg">Llamar<span className="sr-only"> a {name}</span></ButtonAnchor>
```
In forms use `SubmitButton` (`components/forms/submit-button.tsx`): same props, always `type="submit"`,
busy while the form is pending (`pendingLabel`, default "Guardando…"), `size="lg"` by default.

### `IconButton`, `IconLink`, `IconAnchor` — `ui/icon-button.tsx`
Round 44 × 44, icon only: `<button>`, Next `<Link>`, plain `<a>` (tel:, WhatsApp). `icon` and `label` (required, becomes aria-label). `variant`: `secondary` · `dark` · `primary` · `soft` (orange tint) · `neutral` (grey tint) · `ghost`. `soft` and `neutral` are for lists where the action repeats on every row.
```tsx
<IconLink href={`/${town}/conductores`} icon="arrowLeft" label="Volver a conductores" />
```
For a driver's WhatsApp + call as icons use `ContactIconButtons` (`components/contact-buttons.tsx`; `tone`: `strong` for the row that matters now, `quiet` for the rest, `raised` on a colored card).

### `TabNav` — `ui/tab-nav.tsx`
Tabs that are links: `label` (of the `<nav>`), `items` (`key`, `href`, `label`), `active`, `indicatorName` (unique per page), optional `transitionTypes` and `scroll`. Optimistic `aria-current`; the brand underline slides to the new tab as a shared view transition. Used for the Remises tabs (`[town]/(taxis)/taxi-tabs.tsx`) and the bus direction (Ida / Vuelta). An underline, not a pill: during the slide it is drawn above the labels.

### `StarRating` — `ui/star-rating.tsx`
Read-only stars: `average` (0–5, partial stars), optional `count` ("(8)"), `className`. One image for screen readers ("4,8 de 5 estrellas, 8 calificaciones"). For drivers, pass the `RatingSummary` from `getRatingSummaries()` (`lib/data/ratings.ts`); `DriverCard` takes it as `rating` and shows nothing without ratings.

### `Chip`, `ChipLink`, `ChipButton` — `ui/chip.tsx`
Pills. `Chip` static tag; `ChipLink` filter that navigates (`current` → aria-current="page", dark when current); `ChipButton` toggle with `pressed` (aria-pressed). Group them in `<nav aria-label>` + `<ul>` (links) or a `role="group"` (buttons).

## Surfaces

### `Card`, `CardLink`, `cardStyles` — `ui/card.tsx`
White surface, big radius, soft shadow. `padding`: `none` · `sm` (p-4) · `md` (p-5, default). `elevation`: `card` (rounded-3xl, default) · `row` (rounded-2xl, lighter).
`Card` takes `as` (`article` for a self-contained item — give it `aria-labelledby`; `section`; `li`), `padding` (`none` · `sm` · `md`), `elevation` (`row` · `card`) and `tone` (`surface` · `accent`: soft orange, for the one item that is "now", like today in the duty calendar). `CardLink` is a whole card that navigates and lifts on hover.
```tsx
<Card as="article" aria-labelledby={titleId} className="flex flex-col gap-3">…</Card>
<CardLink href={href} padding="sm" className="group flex items-center gap-4">…</CardLink>
```

### `ListRow`, `ListRowLink`, `ListRowButton` — `ui/list-row.tsx`
Rows with `leading` (avatar, icon tile), `title`, `description`, `trailing` (price, badge). `ListRowLink` adds a chevron that nudges on hover. `ListRowButton` is a real `<button>` with the same look and the state layer, for an action in place (share, copy), no chevron. Put them in `<ul className="flex flex-col gap-2"><li>`.
```tsx
<ListRowLink href={href} leading={<Avatar name={name} size="sm" />} title={name} description="Disponible hasta las 14:00" />
```

### `IconTile` — `ui/icon-tile.tsx`
Decorative icon on a soft tile: the `leading` of a row, the corner of a summary card. `icon`, `tone` (`neutral` · `accent` for the one main thing), `size` (`sm` round 40 px · `md` rounded square 48 px).
```tsx
<ListRowLink href="/ingresar" leading={<IconTile icon="logIn" />} title="Ingresar" />
```

### `ShortcutLink` — `ui/shortcut.tsx`
A large icon tile with a one- or two-word label below (the home page "Accesos directos"). `icon`, `label` + any `Link` prop. Four per row: `<nav aria-label="Accesos directos"><ul className="grid grid-cols-4 gap-3">`.

### `MediaCardLink` — `ui/media-card.tsx`
A `CardLink` with a photo on top (16:10), `title` and `description`. `image` is a static import from `src/assets/photos/` (size and blur placeholder come with it), `sizes` the width the card really gets. The photo is decorative (`alt=""`) and zooms a little on hover. Photos and their licenses: `src/assets/photos/README.md`.

## Status

### `Badge` — `ui/badge.tsx`
`tone`: `neutral` · `positive` · `warning` · `info` · `accent`. `dot` adds a dot, `live` a breathing dot (happening now). `size`: `xs` · `sm`. The text must state the status (color is never the only cue).
```tsx
<Badge tone="positive" live>De guardia ahora</Badge>
<Badge tone="accent" size="xs">Ahora</Badge>
```

### `Notice` — `ui/notice.tsx`
Inline message with icon. `tone`: `success` · `error` · `warning` · `info`; optional `title`. Errors get role="alert", the rest role="status"; `live={false}` for permanent guidance (no role). Rises in.
For Server Action results use `ResultNotice` (`components/forms/result-notice.tsx`) with the `ActionResult`.

### `EmptyState` — `ui/empty-state.tsx`
`title` (required), `icon`, children (what to do next), `action` (usually a `ButtonLink size="sm"`).

### `ErrorState` — `ui/error-state.tsx` (client)
Body of every `error.tsx`: `message`, `onRetry={retry}`, optional `exit={{ href, label }}`. Never show the raw error.

### `Skeleton` — `ui/skeleton.tsx`
Loading placeholder: size it like the content (`className="h-44"`) to avoid layout shift. Carries `data-skeleton` (E2E waits on it). Use as a `<Suspense fallback>`.

### `Spinner` — `ui/spinner.tsx`
Decorative busy ring. Usually you want `Button loading` instead.

## Forms and controls

Fields live in `components/forms/field.tsx`: `Field` (input), `TextAreaField` (never resizable: `TEXTAREA_CLASS`), `SelectField`. Each takes `label`, `name`, `hint`, `error` and wires `aria-describedby` / `aria-invalid`. Their classes come from `ui/control.ts` (`CONTROL_CLASS`, `TEXTAREA_CLASS`, `SELECT_CLASS`, `LABEL_CLASS`, `HINT_CLASS`, `ERROR_CLASS`) — use those for any custom control.
```tsx
<Field label="Teléfono" name="phone" type="tel" hint="Con código de área, sin el 15." error={errors.phone} />
<SelectField label="Destino" name="destinationId" defaultValue={id}>{options}</SelectField>
```

### `Switch` — `ui/switch.tsx` (client)
Checkbox with role="switch". `label`, `description`, plus any input prop (`checked`/`onChange` or `defaultChecked` + `name`).

### `SegmentedControl` — `ui/segmented-control.tsx` (client)
2–4 exclusive views ("Día / Noche"); the white pill slides. `label` (visually hidden), `name`, `options`, `value`, `onChange`. For options that change the URL use `ChipLink`s instead.

### `RadioGroup` — `ui/radio-group.tsx` (client)
Exclusive options as rows in one card. `legend`, `name`, `options` (`value`, `label`, `description`, `disabled`), controlled (`value` + `onChange`) or uncontrolled (`defaultValue`).

### `Stepper` — `ui/stepper.tsx` (client)
Whole number with − / +. `label`, `min`, `max`, `defaultValue` or `value` + `onChange`, `name` (submits through a hidden input). When each step must hit a Server Action (like `RideControls`), keep that form and borrow the step classes instead.

## Overlays — `ui/dialog.tsx` (client)

```tsx
const dialog = useDialog()                       // { ref, open, close }
<Button onClick={dialog.open}>Cancelar viaje</Button>
<Dialog controls={dialog} title="¿Cancelar el viaje?" description="Deja de aparecer en el sitio."
  footer={<><Button variant="ghost" autoFocus onClick={() => dialog.close()}>Volver</Button>
           <Button onClick={confirm}>Sí, cancelar</Button></>} />
```
- `Dialog`: centered confirmation. `Sheet`: bottom sheet on phones (centered from `sm`), for pickers and forms.
- Props: `controls`, `title` (rendered as the dialog's h1), `description`, `children`, `footer`, `dismissible` (tap outside; false for unsaved forms), `onClose`.
- Put `autoFocus` on the safe action (Cancelar/Volver) or the first field. The close × is last in the DOM on purpose so initial focus lands on content.
- Forms inside: put the buttons inside the `<form>` in `children` (the `footer` is outside any form). Close on success with `dialog.close()` from the action.
- Custom body with its own logic (e.g. the duty grid sheet): `<dialog ref={ref} data-variant="sheet" {...useDialogBehavior(controls, { onClose })} className={dialogStyles('sheet')}>`. Destructure `ref` from the controls before passing it (React Compiler lint). If content depends on state cleared in `onClose`, clear it after `dialog.getAnimations()` settle so it does not go blank while sliding out.

## Data display

- `Avatar` (`ui/avatar.tsx`): `name`, `src` (full URL or null → initials), `size` `sm` · `md` · `lg` · `xl`. For drivers use `DriverAvatar` (`size` `compact` · `small` · `large`; builds the storage URL; `transitionId` only on the directory card ↔ profile pair).
- `Price` (`ui/price.tsx`): `pesos`, `size` `sm` · `md` · `lg`, `suffix` ("por persona").

## Layout

- `PageHeader` (`ui/section.tsx`): the page `h1` + optional `lead`.
- `Section`: `<section aria-labelledby>` with an h2 `title`, optional `action` (e.g. a "Ver todos" link) and children. `id` is required.
- `Reveal` (`ui/reveal.tsx`): wrapper that rises in on scroll (CSS only). Below the fold only.
- `AppShell` (`components/app-shell.tsx`): the frame of the town site, dashboard and admin (optional header, nav, `main` as a `@container`). Side gutters are 20 px (`px-5`) at every width. The town site has no header. Lists inside switch columns by container size: `grid gap-3 @2xl:grid-cols-2`.

## Icons and navigation

- `Icon` (`components/icon.tsx`): `name`, `filled`, `className` (default `size-6`). Decorative (aria-hidden). `ICON_NAMES` lists them.
- `BottomNavigation` (`components/bottom-navigation.tsx`): `label`, `items` (`key`, `href`, `icon`, `label`), `active`. The bottom bar / desktop sidebar behind `TownNavigation`, `PanelNavigation` and `AdminNavigation`: optimistic `aria-current`, sliding `NavIndicator`, `NAV_LATERAL` page transition.
- `NavIcon`, `NavIndicator`, `NAV_CLASS`, `NAV_LIST_CLASS`, `NAV_LINK_CLASS` (`components/nav-icon.tsx`): its pieces (the `/ui-kit` demo uses `NAV_LINK_CLASS` + `NavIcon`).

## Domain components (src/components)

Theme and settings: `ThemePicker` (Claro / Oscuro / Automático, saved in localStorage), `ThemeWatcher`
(root layout only), `TownPicker` (the towns as rows, the current one checked), `TownSwitcher` (the home
page location button + sheet), `ShareAppButton` (share sheet or copy the link). The theme logic is in
`src/lib/browser/theme.ts`.

Ride requests (spec `2026-11-30-ride-requests-design.md`): `RideRequestRoute` (pickup and destination as
a dot, a line and a square, with "Desde" / "Hasta" in words), `NotificationToggle` (asks the browser for
notification permission on a tap; renders nothing on the server or without the API), `LiveRefresh` and
`useLiveRefresh` (`components/live-refresh.tsx`: listen to a public Broadcast topic and `router.refresh()`
a signed-in page; `data-connection` for E2E; the lower-level `useBroadcastChanges` and `useDueAt` call a
function instead), `ActiveRideRequest` (the floating popup above the bottom bar while this device waits
for a driver; root layout only). System notifications go through `notify()` in
`src/lib/browser/notifications.ts` (notification-only service worker `public/sw.js`). Icon `bell` for
notifications and requests.

Reuse these before building a new card for the same data: `DriverCard`, `DriverAvatar`, `SharedRideCard`,
`BookingPicker`, `ContactButtons` (WhatsApp + call), `FareList`, `DriverFilters` (the directory's filters panel: button + sheet + removable pill), `AvailableNow`
(realtime list), `UpcomingDutyShifts`, `AuthPage`, `PageTransition` (+ `NAV_FORWARD`, `NAV_BACK`).
Admin pieces are in `components/admin/` (`ActionButton` with optional confirmation sheet, `DutyGrid`,
`AdminDriverCard`…); `admin/styles.ts` maps the admin `Tone` to Button variants (`TONE_VARIANT`, `buttonClass`).
