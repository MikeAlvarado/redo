# CLAUDE.md — Mike Alvarado portfolio (Redo Media design study)

A pixel/motion-faithful recreation of the layout and interaction design of
redomedia.co, rebuilt as Mike Alvarado's portfolio. All content is Mike's
(placeholders marked `TODO(mike)`); all shipped assets are original. The
reference material lives in `/reference/` and is quarantined — `npm run
check:assets` fails the pipeline if `src/` ever references it.

## Architecture

- **Entry**: `index.html` → `src/main.tsx` (fonts + globals.css) → `App.tsx`.
- **Providers**: `LanguageProvider` wraps the site. It exposes two SPLIT
  contexts (`LanguageValueContext`, `LanguageSetterContext` in `src/i18n/context.ts`)
  so a setter identity can never re-render value consumers. Language persists to
  `localStorage["portfolio.lang"]` through `useLocalStorage`
  (`useSyncExternalStore`-backed, cross-tab safe). Default is `en`, never
  sniffed from the browser. Language never appears in the URL.
- **Motion split** (never duplicated across libraries):
  - *Scroll-driven* work (pins, scrubs, one-shot scroll reveals, count-ups)
    lives in GSAP + ScrollTrigger, always through `useGSAP` from `@gsap/react`
    (StrictMode-safe cleanup), always inside a hook — never in a section body.
  - *Component-state* work (mount intros, hover, overlay enter/exit, shared
    element `layoutId`) lives in `motion`.
  - Lenis provides smooth scrolling; `useLenis` syncs it to `gsap.ticker` and
    `ScrollTrigger.update`. Lenis ≥1.x animates native window scroll, so
    `scrollerProxy` is unnecessary for pinning (see Decision log).
- **Sections** compose hooks + markup only. If a section needs bespoke motion
  math it gets a colocated hook (`Services/useServiceRow.ts`,
  `Showcase/useShowcaseSlides.ts`).
- **Data layer** (`src/data/`): projects, services, journey cards, clients,
  testimonials, stats. Localized fields are `LocalizedString`
  (`Record<'en'|'es', string>`), picked with `l()` from `useLanguage`. Chrome/UI
  strings live in the dictionaries (`src/i18n/en.ts` / `es.ts`), which share the
  `Dictionary` type — a missing key in either language is a compile error.
- **Overlay state** lives in `location.hash` (`#project/<slug>`), read via
  `useSyncExternalStore` on `hashchange`, so an open project survives refresh
  without a router.

## Hook inventory (`src/hooks/`, one file + one test each)

| Hook | Owns |
|---|---|
| `useLenis` | Lenis instance, gsap.ticker sync, `scrollToAnchor`/`pauseLenis`/`resumeLenis` module registry |
| `useScrollProgress` | 0..1 ScrollTrigger progress for a ref'd element (ref + callback, no per-frame setState) |
| `useWordReveal` | Statement pin + per-word opacity wipe; pure math exported as `wordProgress`/`wordOpacity` |
| `useCardFan` | Journey deck, replicating the reference per tier (sticky stack <1440 / pinned flip-fan row ≥1440); pure math exported as `stackCardEntry`/`rowCardState`/`rowHeadingOpacity` |
| `useParallax` | Scrubbed background translate/scale for the closing card |
| `useRevealOnScroll` | Shared one-shot enter reveal (y/opacity, optional selector + fn stagger) |
| `useCountUp` | Stat number roll with fixed leading zero; final value under reduced motion |
| `useLiveClock` | Ticking clock, `America/Monterrey`, interval cleaned |
| `useMarquee` | Marquee pause on hover/focus; static flag under reduced motion (loop itself is CSS `animate-marquee`) |
| `useScrollSpy` | Active section id from IntersectionObserver, drives nav state |
| `useScrolledPast` | Boolean "scrolled past 60% of the viewport" flag (`useSyncExternalStore` on scroll), drives the nav shrink |
| `useHeroRecede` | Scrubbed hero exit: the hero card scales down, lifts and dims while the next section slides over it |
| `useMediaQuery` | `matchMedia` via `useSyncExternalStore` |
| `usePrefersReducedMotion` | Single source of truth, built on `useMediaQuery` |
| `useLocalStorage` | Typed, validated, `useSyncExternalStore`-backed storage with cross-tab sync |
| `useLanguage` | `{ lang, setLang, t, l }` from the split contexts |
| `useLanguageFade` | Short WAAPI crossfade on language change (skipped under reduced motion) |
| `useBodyScrollLock` | Locks scroll (overlay/menu), pauses Lenis, restores exactly |
| `useFocusTrap` | Focus containment + restore for overlay and mobile menu |
| `useCarousel` | Embla wrapper: `viewportRef`, selected index, scroll fns, can-scroll state |

## Conventions

- Function components only; React 19 `ref` as prop; no `forwardRef`, no classes.
- No `useEffect` for derived state; `useSyncExternalStore` for anything outside
  React (storage, media queries, hash).
- **Flexbox first.** `npm run check:layout` reports every grid utility in `src/`.
- Comments: only (1) non-obvious formulas, (2) license/legal constraints,
  (3) browser/library workarounds with a link — plus `TODO(owner): reason`.
  `no-inline-comments` is enforced by ESLint; the rest is reviewed by grep.
- Colocation: each section folder holds its component, optional hook, and
  barrel `index.ts` exposing one symbol. No deep imports across sections.
- All user-facing strings (aria-labels and alt text included) come from the
  dictionaries or localized data fields.

## Layout exceptions

None. `npm run check:layout` reports zero grid usage. (Deliberate overlaps —
journey deck cards, carousel arrows over peeking slides, layered card
backgrounds, founder-card overlap — use absolute positioning or negative
margins, which flex cannot express; that list is overlap-only, not grid.)

## Decision log

- 2026-08-24 — Hoisted the nested `redo/redo` Vite scaffold to the repo root:
  single-app repo, paths match the brief.
- 2026-08-24 — Node 24.19.0 (latest LTS via nvm): local 22.21.1 failed jsdom
  30's `^22.22.2` floor; 24 satisfies every engine range.
- 2026-08-24 — TypeScript held at 6.0.3: typescript-eslint 8.68 peers
  `>=4.8.4 <6.1.0` (TS 7.0.2 is the Go-based compiler, unsupported there).
- 2026-08-24 — ESLint held at 9.39.5: eslint-plugin-jsx-a11y 6.10.2 peers
  eslint ^3–^9. Both holds keep runtime deps newest; this is why
  `npm outdated` lists eslint/@eslint/js/typescript (and @types/node, pinned to
  the Node 24 line).
- 2026-08-24 — Fonts: site loads commercial Times Now → substituted
  **Instrument Serif** (open); UI face is **Mona Sans Variable**, which the live
  site itself loads and is SIL OFL. Self-hosted via @fontsource (no external
  requests, deterministic e2e).
- 2026-08-24 — Journey section follows the LIVE SITE (cards deal into a pinned
  stack with alternating tilt), not the brief's "fan spread" description; the
  hook keeps the brief's `useCardFan` name. ~~Mobile flattens to a vertical
  stack.~~ (Reversed 2026-08-25, see Audit pass below.)
- 2026-08-24 — Marquee loop is a CSS keyframe animation (translate -50% on a
  duplicated track); the hook only manages pause/reduced-motion. Cheaper than a
  JS rAF loop, same visual.
- 2026-08-24 — Lenis wired per its official GSAP recipe (scroll → ScrollTrigger.update,
  raf → gsap.ticker). `scrollerProxy` omitted: Lenis 1.x scrolls the real
  window, so ScrollTrigger pinning works natively.
- 2026-08-24 — ~~Live-site "founders" section omitted: solo portfolio.~~
  (Reversed 2026-08-25: built as a data-driven contact-card section, see Audit
  pass below.)
- 2026-08-24 — Clock timezone `America/Monterrey`, location code "MTY, MX".
- 2026-08-24 — Testimonials crossfade uses the official `embla-carousel-fade`
  plugin (same 8.6.0 major as core) instead of hand-rolled stacked slides.
- 2026-08-24 — `tailwind-merge` extended with the custom font-size utilities
  (`text-hero/section/statement/numeral`) — stock config classifies unknown
  `text-*` as colors and silently drops them.
- 2026-08-25 — Language toggle renders `EN`/`ES` as DOM text (not CSS
  `uppercase`): accessible names must match what tests and AT users see.
- 2026-08-25 — Reference assets could not be downloaded (browser privacy layer
  blocks reading Framer CDN URLs); measurement done via computed styles and
  screenshots instead, which the brief's rules made sufficient.

### Audit pass (2026-08-25) — reversals and new decisions

- **REVERSED** "Mobile journey flattens to a vertical stack" (2026-08-24). The
  live site keeps the pinned tilted deck at every width. The flatten was a
  permission the original brief offered that the reference contradicts. The
  section now renders ONE JSX tree at all widths; `useCardFan` drives a
  `stack` mode (<90rem: deal-in staircase, measured −4/+4/−4, card 3 ~38%
  lower, ~72vw cards, pin 135%) and a `fan` mode (≥90rem: the live desktop
  behavior — three 334×464 cards whose backs form a mountain triptych, rotateY
  flip, then fan to −15/0/+10 over a 240% pin). Evidence:
  `reference/shots/{430,1240,1440}-journey-p*.jpg`, `reference/measure-live*.json`.
  ~~fan mode~~ (Fan mode removed 2026-08-26, see Visual polish pass below.)
- **CORRECTED** the pass-1 "deal-into-stack is the desktop behavior" reading:
  that was the sub-1440 breakpoint variant (verified at 1240 and 1322); at 1440
  the reference flips and fans. Card 1 is SILVER (light face, dark text), not
  charcoal — retoned.
- **REVERSED** the invented mobile showcase carousel (86% slides + dots). The
  live mobile showcase is a vertical list with per-card captions
  (`reference/shots/430-showcase.jpg`). Embla now deactivates below 768px via
  its `breakpoints: {active:false}` option — same tree, arrows and the
  desktop caption hidden by CSS, per-slide captions shown, dots removed.
- **REVERSED** the mobile testimonial layout: live mobile puts a small portrait
  + name/role header row above the quote, wordmark bottom-left
  (`reference/shots/430-reviews.jpg`). Rebuilt with CSS-swapped header/footer
  blocks in one tree.
- **REVERSED** "founders section omitted." This pass's spec includes it as a
  contact card section; built `Founders` (stats → closing) driven by
  `src/data/founders.ts`, valid with 1–3 entries (Mike ships alone).
- Nav mobile trigger corrected: 36px circle, hairline border, 4-dot diamond
  glyph drawn inline (was a 40px rounded square with a lucide hamburger).
- Journey heading now carries an explicit `\n` break (two lines below 90rem,
  matching the reference's mobile/tablet variants; hidden via `deck:hidden` at
  1440 where the reference sets one line). Kept italic on "you" everywhere even
  though the reference's 1440 variant italicizes "in" instead — the reference
  is internally inconsistent between its own breakpoints; one dictionary
  string cannot vary its emphasis per viewport, and "you" is the emphasis the
  stack variants use.
- DOM-querying hooks (`useCardFan`, `useWordReveal`, `useRevealOnScroll`,
  `useServiceRow`) now warn loudly in dev when their query matches nothing —
  the silent empty query is how the deck defect survived — each covered by a
  test, plus a JourneyCards test asserting `[data-deck-card]` exists at every
  width.
- `npm run compare` added: captures reference + build at 4 viewports (en+es for
  the build) across enter/mid/leave frames (pin progress 0/33/66/100 for pinned
  sections), builds side-by-side contact sheets, and gates on hand-assigned
  verdicts in `reference/compare/verdicts.json` → `reference/compare/report.md`.
  Exits non-zero on any FAIL or missing verdict.

### Findings from the first full compare run (2026-08-25, all fixed)

- Mobile services on the live site are an ACCORDION (collapsed numbered rows
  with a + toggle; the deliverables + thumbnail expand) and a cream CTA sits
  under the list on mobile. Rebuilt `ServiceRow` as one tree: the panel is a
  max-height/opacity collapsible below `md`, always open at `md+`; toggle is
  `md:hidden` with `aria-expanded`/`aria-controls`. Mobile-only CTA added.
- The live site REORDERS sections on mobile: reviews follow the showcase, the
  client wall follows stats. Implemented with flex `order-*` wrappers on
  `main`'s children (`md:order-none` restores source order) — DOM order stays
  the desktop order, so no tree changes.
- The client wall heading is small dim UI text (not a display heading) and its
  tiles are compact (3-up mobile, ~64px tall; denser on desktop). Restyled;
  headings' `*` markers removed from the grid dictionary strings.
- Mobile stats keep the numeral-left row layout (I had stacked them);
  `--text-numeral` re-clamped to ~44px mobile / 80px desktop (measured).
- "Featured work" enters as a scrubbed GHOST (~2.7x, fading in) on the live
  site → `Showcase/useGhostZoom.ts`. Its from-opacity is 0 (not the visual
  ~0.12) so axe doesn't flag the resting state; the fade-in reads the same.
- Deck stack timing corrected: card 1 is already settled at pin start on the
  live site (cards 2 and 3 deal during the pin); settle x-offsets tightened
  (silver tucks behind red). Deck fan starts with the three backs JOINED as one
  wide landscape that splits before the flip. `useCardFan` now applies its
  progress-0 state at mount — before this, cards rendered untransformed until
  the first scroll tick (the p0 frames caught it).
- The statement column was too narrow (66rem vs the reference's ~78rem measure)
  and its mobile floor too small → `max-w-[77rem]`, min 2.25rem.
- Journey section gets `overflow-x-clip`: the over-rotated entering card's
  AABB exceeds a 320px viewport (the reference overflows there too; our gate
  doesn't allow it).
- Footer stacks email-above-copyright on mobile (matches reference).
- The reference's PHONE patterns extend to ~810px (Framer tablet boundary): at
  768 the live site still shows the accordion/list/mobile order. Added a
  `tab:` breakpoint (50.625rem) and moved every pattern switch that the
  compare run proved belongs there from `md:` to `tab:` (services, showcase,
  testimonials, stats, grid columns, founders row, section order).
- At true 1440 the live testimonials are a SLIDING peek carousel with ghost
  arrows (the full-width crossfade card I measured in pass 1 was the sub-1440
  variant seen through the browser extension at 1322 CSS px). Converted:
  Embla fade plugin removed, 72% center slides with dimmed peeking neighbors
  and arrows at `deck:`, dots kept. The original brief's "crossfade" call is
  another spec-vs-site conflict resolved in the site's favor.
- The desktop closing footer carries quick links (Services / Featured Work /
  Reviews) right of the email — added at `nav:`.

### Visual polish pass (2026-08-26) — deck unification, photo treatment, grain, menu

- **REVERSED** the journey `fan` mode (2026-08-25). The flip-and-fan variant
  exists on the reference only at ≥1440 CSS px — a Framer breakpoint boundary
  that real desktop windows essentially never satisfy (browser chrome, visible
  scrollbars, or zoom put the viewport at 1439.x), so almost every desktop
  visitor sees the tilted pile. Worse, our implementation decided the mode in
  JS (`useMediaQuery('(min-width: 90rem)')`) while layout came from the CSS
  `deck:` variant: two sources of truth sitting on the exact width of a common
  screen. Whenever they disagreed (or before the first ScrollTrigger tick in
  fan mode) the section rendered a clipped row of `deck-back.svg` backs. Fix:
  fan mode, the back faces, `deck-back.svg`, and the JS media query are all
  deleted. One JSX tree, one pile, deal-in staircase everywhere; card width is
  continuous CSS — `min(72vw, max(320px, 22vw))` — so there is **no breakpoint
  at all** to disagree about. Verified structurally identical at
  1280/1380/1439/1440/1441/1600 (`reference/compare/deck/`). `--breakpoint-deck`
  survives only for the testimonial carousel, whose variants are CSS-only
  (single source of truth, no JS mirror).
- Hero + closing backdrops are now treated **photographs** (the reference's
  look is photographic texture under a red-orange wash, not a gradient):
  desaturated CC0 photo base (`grayscale(1) contrast(1.1) brightness(1.15)`),
  multiplied under the measured accent gradient, a `screen` radial to lift the
  hotspot, vignette, grain. Two-size `srcset` WebP, `fetchpriority="high"` on
  the hero only, lazy on the closing. Sources + licenses in NOTES.md; the
  layered SVG ridge backdrops (`HeroBackdrop`/`ClosingBackdrop`) are deleted.
- `GrainOverlay` now animates: 200px `feTurbulence` tile, 8 discrete
  `background-position` jumps over 0.8s with `steps(1)` (~10fps — reads as TV
  static; smooth translate reads as drift). Opacity 7% on hero/closing, 5% on
  journey cards, 4% on testimonial cards. Under reduced motion the grain stays
  visible but static (CSS media query kills the animation). No JS, no canvas,
  one keyframe on a composited layer.
- **REVERSED** the original brief's full-screen mobile menu overlay. The
  reference expands the nav pill itself into a dropdown (measured at 430×932:
  panel inset 24, links 18px/500 cream on a 54px pitch at 20px inset, 1px
  white/12% dividers, full-width cream CTA 40px tall with 16px margins, page
  visible and blurred behind). Rebuilt as a Motion height-auto morph of the
  pill's own container with staggered content fade; trigger toggles with
  `aria-expanded`/`aria-controls`, focus trapped across the whole nav
  (`useFocusTrap` learned to skip `display:none` elements — the desktop links),
  Escape and outside-tap close, focus returns to the trigger. **Body scroll is
  NOT locked** — measured on the reference: the page scrolls behind the open
  dropdown, so `useBodyScrollLock` is no longer used by the menu (the project
  overlay still locks). The language toggle lives as a quiet labeled row above
  the CTA (no reference equivalent — deviation logged in NOTES.md).
- `npm run compare` extended: `nav-open` rows at every viewport (menu opened at
  <900px on both sites; the plain desktop bar at 1440 where no menu exists) and
  a build-only deck acceptance sweep at 1280/1380/1439/1440/1441/1600 ×
  p0/p50/p100, gated by verdicts like every other row.

### Journey deck (2026-08-26, FINAL) — replicate the reference exactly, per tier

- **Journey deck replicates the reference exactly per tier; all invented deck
  choreography withdrawn. Measurements recorded with their viewport widths.**
  The fan-spread and split-with-beat designs from earlier the same day are
  gone — they descended from a measurement taken in a zoomed browser (window
  1760px, `innerWidth` 1322, i.e. the sub-1440 tier misread as "the" desktop
  behavior). New rule: **before recording any measurement of the reference,
  assert `window.innerWidth` in the measured page and write it into the
  notes** (tables + widths: `reference/tokens.md`).
- Two tiers, both scroll-scrubbed (spring probes negative), boundary 1440px:
  - **<1440 ("stack")**: the section is NOT pinned. Three ~281×383 cards sit
    in flow ~595px apart, each CSS `position: sticky` at 263px from the
    viewport top, so later cards slide over earlier ones into a covered pile
    (settle tilts −4/+4/−4 on the cards, z = arrival order) that releases as
    a whole and scrolls away. Approaching cards ease from over-rotated
    entries (−9/+10/−20) over their last ~500px ('top 85%' → 'top 263px'
    scrub triggers, no pin); card 1 also fades in. The heading is sticky at
    ~120px and rides above the pile.
  - **≥1440 ("row")**: a pinned (+=240%) viewport block. The three card
    backs (deck-back.svg triptych, restored) start joined as one landscape at
    scale 1.2, shrink to scale 1 by p0.32 (the 32px gaps open at the 366px
    slot width), hold face-down to p0.6, then flip rotateY 180→0 (slight
    stagger) while tilting to −15/0/+10 and pulling spacing in to 335px;
    settled fan holds and scrolls away. Heading fades in over p0.03–0.18.
- One JSX tree; the tier is decided by a single `useMediaQuery('(min-width:
  90rem)')` value that drives BOTH the layout classes and the hook — the JS/CSS
  two-sources-of-truth mismatch that broke the old fan cannot recur. Pure
  math exported and unit-tested per tier (`stackCardEntry`, `rowCardState`,
  `rowHeadingOpacity`). Reduced motion renders each tier's settled state with
  no triggers (sticky stacking still happens — that is scrolling, not
  animation). Card hover lift removed: not present in the measurements, and
  invented choreography is out.
- `npm run compare` deck sweep replaced: reference-vs-build columns at 1500,
  1200 and 430 (one width per tier, `innerWidth` asserted), stepped through
  the section going down (d0–d100) and back up (u70–u0).

### Animation review (2026-08-26, same day) — fixes from a full motion audit

- **Motion (the library) never respected reduced motion**: only the GSAP hooks
  gated on `usePrefersReducedMotion`. Added `<MotionConfig
  reducedMotion="user">` at the app root (kills transform/layout animations —
  hover springs, overlay slide, `layoutId` — for RM users while keeping safe
  opacity fades) and manually zeroed the mobile menu's height morph + stagger
  under RM, since a height animation is neither transform nor layout and the
  config alone would not stop it.
- (Two deck-specific findings from this audit — a z-order flip timing and a
  deal-in opacity pop — applied to since-withdrawn invented deck designs and
  are moot under the final replicate-the-reference deck.)
- Audited and left as-is: `useWordReveal` (quickSetter, no per-frame React),
  `useRevealOnScroll`/`useServiceRow` (one-shot `once: true` reveals),
  `useGhostZoom`/`useParallax` (scrubbed, RM-gated), `useCountUp` (RM shows
  final value), marquee (CSS keyframe, static branch under RM), grain
  (steps(1) background-position, CSS-stopped under RM), Embla autoplay
  (disabled under RM), `useLanguageFade` (280ms WAAPI dip, RM-gated).
  `useScrollProgress` is currently consumed by no component — kept because
  the brief's hook inventory specifies it.

### Definitive fixes (2026-08-27) — deck parameters, hero exit, nav shrink, back grain

Verified against the reference at Mike's real viewport (~2000px CSS). The row
deck choreography (joined panel → gaps → flip fan) was correct; these are
parameter and missing-piece fixes only.

- **Deck card width is responsive, not frozen at the 1500px measurement.**
  `ROW_CARD_WIDTH = 334` stays only as the unit-test default; the hook now
  measures `cardW = clamp(300, containerWidth * 0.223, 470)` (334 at 1500,
  ~446 at 2000), sets it with `gsap.set`, re-measures on `onRefreshInit`, and
  threads it through `rowCardState(progress, index, cardW)` — every spacing
  (joined `cardW*scale`, gapped `cardW+32`, settle `cardW*(335/334)`) scales
  with it. The `w-[334px]` class is gone.
- **Back art slices proportionally**: `backgroundSize: '300% 100%'` +
  `backgroundPosition: index * 50%` replaced the fixed `1066px 464px` /
  `-366px` slicing that mis-cropped the triptych at any non-334px card width
  (the "seams and cut bands" defect). `BACK_STEP` deleted.
- **No vertical clipping at start scale**: row cards center in the pinned area
  (`top-1/2` + `yPercent: -50`) instead of anchoring `top-6`, so the 1.2×
  panel no longer pokes out. Verified at 2000×1000/1100/1200: card AABBs stay
  inside the viewport at p0.
- **Flip slowed to a readable turn**: `ROW_FLIP_START/END` 0.6/0.7 → 0.45/0.82
  with stagger 0.02 → 0.05, pin `+=240%` → `+=280%` so the gapped hold beat
  survives. Test sample points moved (not weakened) to match.
- **Hero recede added** (`useHeroRecede`): scrubbed over the hero exit
  ('top top' → 'bottom top'), the card goes scale 1 → 0.94, y −3vh,
  brightness 1 → 0.8 from `center top`; skipped under reduced motion.
- **Nav shrinks after the hero** (`useScrolledPast`, `useSyncExternalStore`
  over scroll, flips at `scrollY > innerHeight * 0.6`): wide `bg-black/20`
  bar over the hero → centered `max-w-[62.5rem] bg-black/45` pill past it,
  500ms max-width/background transition.
- **Grain on the deck back faces**: `<GrainOverlay className="opacity-[0.06]">`
  inside the back-face div — the big red joined panel now carries the same
  animated grain as the hero instead of reading flat.

- **Journey card corner radius follows the flip** (`rowCardRadius` in
  `useCardFan`): measured 12px on the reference, and while joined it rounds
  only the outer corners (left card reports `12px 0px 0px 12px`) so the three
  panels read as one rectangle with no notches at the seams. Both faces use
  `rounded-[inherit]` so they follow the GSAP-driven value on `[data-deck-card]`.
- **Nav shrink now actually animates**: it toggled `max-w-none` against a
  length, and CSS cannot interpolate the `none` keyword, so the transition was
  skipped and the pill snapped. Both endpoints are lengths now
  (`max-w-[120rem]` → `max-w-[62.5rem]`).
- **Dot grid retuned to the measured pitch**: reference tiles at 48px; ours was
  24px at 5.5% white, which read as haze rather than a grid. Now 48px with a
  1.2px dot at 10% white.
- **Grain coarsened and made global**: noise tile 200px → 128px to match the
  reference's card tile, plus a fixed full-viewport grain layer at 3.5% (the
  reference carries a page-level grain layer at 0.5 opacity over ~4x the
  viewport; we had grain only on individual cards).
- **DEVIATION, moving grain**: the reference's grain is completely static
  (sampled `background-position` held at `0% 0%` over two seconds, with
  `animation-name: none` and no transform on every grain layer). Mike wants it
  to move, so ours keeps the `grain 0.8s steps(1, end)` animation. Intentional;
  do not "fix" this back toward the reference.

- **Hero is pinned with `position: sticky`, not a scroll transform**: measured
  on the reference, the hero wrapper is `sticky top:0` at full viewport height
  inside the full-page parent, and the hero card itself never scales, fades or
  translates (transform stayed identity and top stayed 0 across a 900px scroll
  sample). The "image recedes" reading comes entirely from the next opaque
  section sliding up over the pinned hero. Implemented in `App.tsx`: hero
  wrapper `sticky top-0 z-0`, every later section wrapper `relative z-10 bg-ink`.
- **Stack-tier cards each get their own sticky containing block**: sharing one
  container made all three release at the same instant, so the last card had
  only the container's bottom padding (160px) of runway against 1350px and
  755px for the first two, and never held at its 263px stop. Each card now sits
  in its own `h-[880px]` slot. The slot must clear the 263px offset plus the
  card's real 402px height before any hold is possible, so 880px gives all
  three an equal ~215px hold.
- **Dot grid tuned brighter again**: 1.2px/10% still read faint against the
  reference; now 1.6px at 14% white on the measured 48px pitch.

- **Stack-tier heading is NOT pinned**: measured on the reference at vw=1189,
  every ancestor of "Where are you in your journey?" is `position: relative`,
  none sticky. Ours pinned it at `sticky top-[120px]` inside an absolutely
  placed container, so the cards slid up through the heading text on their way
  out. The heading is now a normal-flow `mb-14` block for both tiers, and the
  `pt-[390px]` that only existed to clear the absolute heading is gone.

- **Hero also scales down as it recedes** (`useHeroRecede`): comparing the
  reference's own captures at scroll 0 and one viewport down, the hero card
  loses ~25-30px per side on a ~1900px card and its top edge drops ~28px, so
  it scales to ~0.97 while the next section covers it. An earlier pass claimed
  the card never transforms; that measurement had targeted a duplicate hero
  element with opacity 0.001 and was wrong. The recede keys off a numeric
  scroll range (0 to one viewport) because the sticky pin freezes the section's
  own rect, so element-relative start/end would never advance.

### Content migration (2026-08-27) — real material replaces every placeholder

Everything the site says now comes from one of three sources: the `portfolio`
repo (`~/Developer/personal/portfolio/portfolio`, "P"), `Mike_Alvarado_Tech.pdf`
v3.2 (July 2026, "CV"), or `github.com/MikeAlvarado` ("GH"). Nothing is invented.
Three items are deliberately still `TODO(mike)`; see **Deferred** below.

- **`scripts/import-portfolio-content.mjs` generates `src/data/projects.ts`**
  (`npm run import:content`). P groups locale→key (`messages/{en,es}.json`);
  redo groups key→locale (`LocalizedString`), so eleven projects by hand would
  drift between languages. The script reads both JSON files plus `PROJECT_META`
  parsed out of `P/components/sections/Projects.tsx`, runs a parity check that
  **exits non-zero** listing every key/field present in one locale and missing in
  the other (and every `tags` array whose lengths disagree), converts
  `P/public/projects/*` to WebP in `public/projects/` with sharp, and writes the
  typed file with each image's real pixel dimensions. `projects.ts` is generated
  — edit the script, never the file. Verified by feeding it a deliberately
  broken `es.json`: three problems reported, exit 1, no files written.
- **Featured, in carousel order (7)**: vitrina, mediterra, aiMeter, koddaStudio,
  apex, tequilaKaos, reactPractice. Present but not featured: lightcycleArena,
  cloudFunctionsTs, yCombinator, pmp — the last two are credentials and also
  appear in the new strip; they stay in `projects.ts` with `featured: false` so
  nothing dangles.
- **`reactPractice` renders as "React Lab"** (both locales) with its category
  retitled `Open Source` / `Código abierto`. `i18nKey`, slug and image paths are
  untouched; the rename lives in `TITLE_OVERRIDES`/`CATEGORY_OVERRIDES` in the
  import script so a re-import keeps it.
- **`Project` gained `category` and `ProjectImage`.** The spec maps
  `categories[]` from P's `tags` (not `category`) but also asks for the React Lab
  `category` rename, so `category: LocalizedString` is now its own field,
  rendered as the small uppercase eyebrow above the title in the showcase caption
  and the overlay. `cover`/`gallery` are `{ src, width, height }` rather than
  bare paths, so every project image carries its true intrinsic size (the assets
  range from 3:2 screenshots to a portrait certificate; one hardcoded 1200×800
  would have been a lie and a CLS source). Overlay gallery images switched to
  `object-contain` for the same reason.
- **DEVIATION from the spec's repo list: `tequilakaos` is NOT public.** The spec
  named it among the repos safe to link; the GitHub API returns 404 for
  `MikeAlvarado/tequilakaos` (as it does for `Mediterra` and `portfolio`), and
  the account's public repo list does not contain it. Gate 5 ("every `links.repo`
  resolves to a public repository") wins over the enumeration, so tequilaKaos
  keeps `links.live` only. Six repo links ship, all re-verified public:
  vitrina, AIMeter, getapex, lightcycle_arena, cloudfunctions-ts, react_practice.
- **Clients are twelve real organizations** (CV + P), replacing the fictional
  wordmarks. `clients.heading` no longer says "trusted by N organizations" —
  agency language a solo portfolio cannot speak, and an invented number. It now
  reads "Organizations I have built with and for" / "Organizaciones con las que
  y para las que he construido". `marquee.lockup` lost "Trusted by 20+
  organizations" for the laurel-appropriate, factual "Y Combinator S21".
  `ClientWordmark`'s `mono` flair **dropped its `lowercase`**: styling
  "Moneypool", "VantTec" and "Campus Accesible" down to lowercase reads as a
  typo once the names are real. `caps` keeps `uppercase` — all-caps is a
  wordmark convention, lowercase is not.
- **Services keeps its CTA** (the mobile-only cream button under the list) —
  Mike is taking client work. All six rows are retitled to what the CV actually
  evidences, every deliverable traceable to a CV line, and thumbnails are now
  real project screenshots (`/projects/*.webp`) with P's own `imageAlt` strings.
  Heading and sub are written around working together.
- **Stats carry an optional `mark`.** Four real CV numbers (8,000+ Kodda users,
  6 engineers led, 70+ supermarkets, +37% payment completion), each paired with
  the company it came from. `StatRow` grew `prefix`/`suffix`/`group`/`source`
  and `mark?: { src, alt }`; `useCountUp` grew a `group` option
  (`groupStat` in `lib/format`) so 8000 rolls to "8,000". **All four ship with
  `mark` undefined** — nothing in P holds a transparent Kodda/Softtek/Moneypool
  wordmark, and a cropped screenshot or a logo drawn from memory would be worse
  than none, so the row renders the source name as small muted text and takes
  the image only when one is supplied. `Stats.test.tsx` covers both shapes.
- **Testimonials ship empty.** There is not one quote in P, CV or GH, so
  `testimonials` is `[]` and `Testimonials` returns `null` (the hook-bearing
  body moved to an inner `TestimonialCarousel`). `Testimonials.test.tsx` covers
  0/1/2/11 entries, so the section works the day real quotes arrive. Because the
  section is gone, `SECTION_IDS` in `lib/site.ts` now **derives** from the data —
  `reviews` drops out while `testimonials` is empty — and Nav and Footer both map
  over it, so neither offers an anchor that resolves to nothing.
- **Credentials strip** (`src/data/credentials.ts` + `sections/Credentials`),
  between founders and the closing card: one wrapping flex row, small UI type,
  hairline dividers, shared reveal, no cards. Only Y Combinator carries an
  `href`. The row sits in an `overflow-hidden` wrapper and is shifted `-ml-px`,
  so the `border-l` of whichever item starts a wrapped line falls outside and
  disappears — dividers survive only between items on the same line, at every
  width, with no dangling tick. It is left-aligned in `max-w-5xl`, matching the
  stats column above it.
- **Journey reframed to an invitation.** The three cards were an agency
  qualifying a prospect ("where are *you* in your journey?"), which has no
  speaker on a personal site. They are now Zero to one / One to many / Hands on
  the tools, and `journey.heading` is "Three ways to\n*build* together" /
  "Tres formas de\n*construir* juntos" — same `\n` + `*italic*` treatment
  `MixedHeading` and the `deck:` variants expect.
- **Copy** now comes from P verbatim where the spec maps it: `meta.*` from
  `Meta`, `nav.work`/`nav.cta`/`nav.openMenu`/`nav.closeMenu` from `Nav`,
  `statement` from `AboutPage.title` (28 words, right at what the pinned reveal
  wants), `closing.heading`/`closing.eyebrow` from `Footer.title`/`description`,
  `closing.rights` from `Footer.rights` (the footer composes
  `© {year} Mike Alvarado.` in front of it, as P does). `CONTACT_EMAIL` moved to
  P's public address, `miguel_l06@hotmail.com`.
- **Founders is one centred card.** Mike only; `w-[305px]` keeps it from
  stretching, `justify-center` centres it, the tilt stays. `FounderLink.label`
  became a `LocalizedString` (for "Email"/"Correo") and the three links now wrap
  in a centred row **without the hairline dividers** — three labels plus icons
  overflow a 249px content box in Spanish, and the card clips. Verified at 390,
  430 and 1440.
- **Contact links** (`src/data/contact.ts`): P's full footer set. `reachLinks`
  (email, WhatsApp, phone, CV) render as a labelled row inside the closing card;
  `socialLinks` (LinkedIn, GitHub, GitHub @MikeAlvaradoBP, X, Strava, Instagram)
  render as a hairline-separated row in the footer. Labels only, no nested
  opacity — the second GitHub is disambiguated the way P labels it.
- **Contrast**: the new 12px eyebrows and the credentials strip failed axe at
  `text-cream/40..50` on black (3.76:1 against a 4.5 floor). They are
  `text-cream/55`/`/60` now. `e2e/axe.spec.ts` was changed to report the failing
  node selectors and summaries instead of just the rule id — the old message
  named the rule but not the element.
- **`e2e/overflow.spec.ts` gained a Spanish clipping sweep at 390 and 430.**
  Page-level `scrollWidth` never catches text clipped *inside* an
  `overflow-hidden` section, which is exactly where longer Spanish strings fail.
  The new test walks every visible text leaf and asserts it is inside both the
  viewport and its nearest clipping ancestor. It scrolls with `mouse.wheel`, not
  `window.scrollTo`: Lenis drives ScrollTrigger off real scroll events, so a
  programmatic jump leaves reveals at opacity 0 and `checkVisibility` would skip
  the very elements under test. Decorative layers (`aria-hidden`, the marquee
  track) are excluded — the parallax backdrop and the duplicated marquee row are
  *meant* to exceed their container.
- Placeholder art deleted: `project-*.svg`, `service-*.svg`, `portrait-*.svg`,
  and `scripts/gen-art.mjs`, which generated all three and now generates nothing
  the site uses. `public/art/` keeps only the hero/closing photographs,
  `deck-back.svg` and the founder portrait placeholder.

**Deferred — the only three `TODO(mike)` left in `src/`:**

1. `src/i18n/en.ts` — `hero.line1` / `line2` / `sub`, in **both** `en.ts` and
   `es.ts`. P's hero is "hey." plus an under-construction notice, which this
   design cannot carry. Mike is writing it.
2. `src/data/stats.ts` — the four stat `mark` images (Kodda, Softtek,
   Moneypool). Mike is supplying transparent wordmarks separately.
3. `src/data/founders.ts` — the portrait. No photograph of Mike exists anywhere
   in P, so `/art/founder-mike.svg` stays. (The spec named
   `public/portrait.jpg`; the placeholder that actually exists in this repo is
   `/art/founder-mike.svg`, and that is what is kept.)

### Project detail overlay (2026-08-27) — three bugs that made it unusable

Reported as "no se puede scrollear ni ver hacia otros lados". Three separate
faults stacked up; every one of them was invisible to the existing suite,
because the overlay test only ever used Tab and Escape.

- **Lenis ate the wheel.** `lenis.stop()` does not remove Lenis's wheel/touch
  listener — it keeps calling `preventDefault()`, so native scrolling inside the
  fixed panel was dead while keyboard scrolling (End/PageDown) still worked, which
  is exactly why it looked like a CSS problem and wasn't. The panel now carries
  `data-lenis-prevent`, Lenis's own opt-out: it skips any event whose composed
  path contains that attribute. Added `overscroll-contain` alongside it.
- **Closing dumped the reader at the top of the site.** `useBodyScrollLock` set
  `overflow: hidden` on `<html>`, which takes the scroll extent away and drops
  the document's scroll position; on unlock the page came back at 0 (measured:
  3189 → 0). The hook now captures `window.scrollY` before locking and restores
  it on cleanup, and `resumeLenis(scrollY)` re-seats Lenis's own `animatedScroll`
  with `scrollTo(y, { immediate: true, force: true })` — restoring the window
  alone is not enough, Lenis would animate back to its stale internal target.
- **The nav painted on top of the overlay.** Every section wrapper in `App.tsx`
  is `relative z-10`, which opens a stacking context, so the panel's `z-50` only
  ever competed *inside* that wrapper while the nav's root-level `z-50` won
  outright — the Back control sat half-buried under the nav pill. `ProjectOverlay`
  now renders through `createPortal(..., document.body)`. Motion's `layoutId`
  cover transition is unaffected (its registry is not DOM-tree scoped).

**From the reference**: redomedia.co has no overlay at all — project details are
real pages at `/featured-work/<slug>`, natively scrolling with Lenis still
running, exiting through a `← Back` pill at the top left (no X). We keep the
hash-routed overlay (see *Overlay state* in Architecture — no router), but took
its exit affordance: the corner X is gone, replaced by a labelled Back pill at
the top of the panel. Its string is `showcase.back`, sourced verbatim from P's
`ProjectsPage.backToProjects` ("Back to projects" / "Volver a proyectos"), and
the now-dead `showcase.closeOverlay` key was deleted from the Dictionary and both
dictionaries. Escape and backdrop-click still close.

Covered by a new e2e case (`overlay.spec.ts`): scroll the page, open a project,
assert the panel has real scroll extent, wheel it, assert the panel moved and the
page behind did not, then close and assert the page is back where it was and
still scrolls. Plus a `useBodyScrollLock` unit test for the position restore.
The reference-vs-build `npm run compare` has no row for this — the reference has
no overlay to compare against.

### Showcase carousel (2026-08-27) — a peeking card scrolls, it does not open

Clicking a dimmed neighbour opened that project instead of bringing it to the
centre, which is not what a peek carousel affords: the neighbours are visibly
*not* the subject, so a click reads as "bring this one here". Only the centred
slide opens now; `isPeeking(index)` gates both the click handler and the
accessible name (`showcase.goToSlide` vs `showcase.openProject`), so the name
always states the action the click actually performs.

Below `tab:` the slides are a plain vertical list with the carousel deactivated,
and there is no "centred" card — every card opens directly, as before. That
decision needs JS to agree with CSS about the breakpoint, so the Embla
`breakpoints` key and the `useMediaQuery` call now share one constant,
`STACKED_QUERY`, and it is expressed in **rem** (`max-width: 50.624rem`) rather
than the old `809px`. Under browser zoom the px query would have drifted away
from `--breakpoint-tab: 50.625rem` by ~90px, opening a band where CSS renders
the stacked list while JS still thinks a carousel is centred — the same
two-sources-of-truth failure that broke the journey deck fan.

Covered in `carousels.spec.ts`: clicking a neighbour centres it and opens
nothing (both directions, including the loop-back), the centred card opens, and
at 430px all seven cards carry "Open project details" with no "Go to project"
button present.

### Fidelity re-check (2026-08-27, post-migration) — 151/151, one defect fixed

`npm run compare` re-run against the live reference after the content migration.
The previous run predated it, so its verdict notes described placeholder content
that no longer exists; they have been rewritten against what the sheets actually
show. Two tool corrections were needed first:

- `reviews` rows were still in the report from **stale screenshots on disk** —
  the build no longer renders that section, but the report is driven by
  `existsSync`, so old `mine-en` captures kept producing PASS rows for a section
  that is gone. Deleted, and their verdicts with them.
- `credentials` was untracked. Added to `SECTIONS` with an empty `ref` list so
  the reference column reads "missing" on purpose rather than the section going
  unexamined.

**Defect found and fixed: the services CTA was missing at desktop.** The
reference renders "Build Your Vision With Us" centred under the service list at
1440 — measured 201x34, radius 8px, background #EAE7E0, padding 10px/20px. Ours
was `tab:hidden`, so it only ever appeared below 810px and desktop visitors got
no call to action at the end of the section — on a site whose whole point is
that Mike is taking client work. It descends from the first compare run's note
("a cream CTA sits under the list on mobile"), which read a mobile-only
placement into something the reference does at every width. The fix is dropping
`tab:hidden` and giving desktop a wider gap (`tab:mt-24`); our pill already
matched the reference's radius, colour and padding exactly, only its
`text-sm`/500 type differs from the reference's 12px/400, kept for consistency
with the site's other CTAs. Report is back to 151/151.

The narrative version of all of this — what is copied, what deliberately is
not, and how to re-check — lives in **`FIDELITY.md`** at the repo root.

Corrections to earlier claims, from this run's evidence:

- **The reference has SIX service rows, not five** (`(06) Full-stack Marketing`
  is visible at 1440). The old "my six vs reference five — content" note was
  simply wrong; the counts match.
- **The reference nests stats inside its "Get In Touch" section**, in a
  two-column row with the founder cards on the left and the numerals on the
  right. Ours are two separate stacked sections (full-width stats, then
  founders). Structural difference, recorded, not yet reconciled.
- Client-wall tiles are uniform height on both (measured 80px at 1440, 56px at
  390); the density gap is real and is content — 7-up x ~5 rows of logo images
  against our 6-up x 2 rows of twelve text wordmarks.

### Recruiter/client review pass (2026-08-31) — head metadata, overlay gallery, Vitrina cover

- **`index.html` head now carries the dictionary's meta strings.** `meta.title`
  and `meta.description` existed in both dictionaries but were consumed
  nowhere; the static head shipped "product designer and engineer" (wrong
  positioning) and a bare title. Now: the en meta title/description verbatim,
  plus `og:type`/`og:title`/`og:description` and a `twitter:card`. `og:image`
  and `og:url` wait for the production domain (TODO(mike) in the file) —
  crawlers need absolute URLs and a PNG/JPG card. Runtime language-sync of the
  head was deliberately skipped: default is en, language never hits the URL,
  and crawlers see the static head anyway.
- **Overlay gallery no longer repeats the cover.** The generated data includes
  the cover as `gallery[0]` for every project; the overlay renders the cover
  as its hero, so the first gallery item duplicated it back-to-back. The
  overlay filters `cover.src` out and hides the gallery list when nothing
  remains (several projects have a one-image gallery).
- **Vitrina's cover is its npm page** (`COVER_OVERRIDES` + matching
  `COVER_ALT_OVERRIDES` in the import script). Its detail shot IS a Mediterra
  screen — the library powers that shop — so the carousel showed two
  near-identical cream-green slides in a row with "Open Source Library"
  sitting over vitamin bottles. The npm page reads "library" at a glance and
  disambiguates the pair at every width.
- Verified this pass: full EN/ES/430 Playwright walks, mobile menu, overlay
  scroll, stats count-up targets (the rolling numerals in mid-scroll captures
  are sampling, not data errors — targets are 8,000/6/70/37).

### Deck back letterboxing (2026-08-31) — square-looking corners on the joined panel

- The joined face-down triptych appeared to have square outer corners. The
  radius logic was correct all along (the visible face always paints in
  identity orientation — the back face's own `rotateY(180deg)` cancels the
  card's flip, so element-space corners are visual corners). The real defect:
  `deck-back.svg` kept its default `preserveAspectRatio` (`xMidYMid meet`), so
  `background-size: 300% 100%` letterboxed the art with ~10px transparent
  bands top and bottom — the rounded corners clipped transparent pixels and
  the visible art started lower with square edges (plus a dark band across the
  panel top). Fix: `preserveAspectRatio="none"` on the SVG so it stretches to
  fill the slice exactly (~4% horizontal squeeze, invisible on abstract art).

### iPhone pass (2026-11-06)

Mike's iPhone in Chrome shows 393 x 657 CSS px with both toolbars up, and
Chrome on iOS keeps them up while scrolling, so the small viewport (svh) is
the one that counts. Measured there and checked in the iOS Simulator
(iPhone 17, Safari: the same WebKit Chrome uses on iOS).

- **Pinned statement** ran under the nav and pushed the marquee off the
  bottom: the paragraph was centred in the whole pin with nothing reserving
  the nav, and 36px type gave nine lines. Below `tab` the paragraph wrapper
  has `pt-24`, the marquee is tighter (`py-9`, `gap-7`), and
  `--text-statement` is capped by height too:
  `clamp(1.5rem, min(1rem + 4.2vw, 4.9svh), 2.6rem)` in a media query.
- **Deck stack** stuck at a fixed 263px, so a 402px card ran past a 657px
  viewport. The offset is `clamp(6.5rem, 50svh - 201px, 263px)` (the card
  centred, never above the nav, never lower than the reference's 263), and
  `useCardFan` reads the computed `top` back for the approach's end instead
  of repeating the number.
- **Closing** was taller than the viewport, so at the end of the page its
  first line sat under the nav. Below `tab`: `pt-28 pb-8`, `gap-4`, a
  `text-base` eyebrow and tighter footer rules; it now fits in 657px.
- **Credentials** below `sm` are one item per line with the dividers off
  (a trailing `|` dangled at the end of every line).
- **Touch targets**: the nav trigger keeps its 36px circle with a 44px hit
  area (`after:-inset-1`); the service toggles are 44px.
- **The badge is never cut** (same day, from Mike's phone: a pulled card was
  sliced where the canvas ended). The canvas now runs half a stage above the
  stage and 1.1 below (`OVER` in `scene.ts`), with the view offset shifted to
  match and the pixel ratio lowered on big stages to stay under 6.5 MP. The
  sideways clamp is gone (the canvas is as wide as the page); up and down
  the card stops at the canvas edge less its own size. Pointer and touch
  handlers moved from the stage to `window`, each starting with a hit test,
  so the card is grabbable wherever it is drawn and anything that misses it
  goes through; a grab swallows the click it would otherwise send to a link
  underneath. The Founders wrapper in `App.tsx` is `z-20` so the overhang
  paints over the neighbouring sections' backgrounds.
- **iOS housekeeping**: `theme-color` and `color-scheme: dark` (toolbar and
  overscroll match the page), `-webkit-tap-highlight-color: transparent`,
  and `ScrollTrigger.config({ ignoreMobileResize: true })` in `main.tsx`,
  because iOS fires a resize whenever a toolbar shows or hides and a
  refresh on each one makes pinned sections jump. `viewport-fit=cover` was
  left out on purpose: nothing here needs to draw under the notch, and the
  default keeps the fixed nav clear of it in landscape.

### UX audit fixes (2026-11-06, same branch)

From an audit of the built site at 393 x 657 and 1440 x 900 (Mike picked
which findings to fix).

- **Social card** (`public/og-card.png`) now shows the closing card's Canova
  *Psyche* with both figures centred, so square crops in chat previews keep
  them; rendered by `scripts/gen-og-card.mjs <origin>` against a served
  build (it borrows the page's loaded fonts).
- **Badge heading sits above the canvas** (`relative z-10`): since the
  canvas overhangs the stage, the strap ran across the sub line.
- **Hero has a "Get in touch" button below `nav`**, where the nav CTA is
  inside the menu.
- **Touch targets**: links keep their look and grow a hit area with an
  `::after` inset (wordmark, EN/ES, footer socials, reach links); the footer
  email has real padding; solid buttons are 44px tall below `tab`;
  credentials are one 45px line each below `sm`.
- **Showcase counter** ("02 / 12") above the desktop caption.
- **Stat roll is 0.8s** (was 1.4s): mid-roll numbers disagreed with the
  body text beside them for too long.
- **Small type**: deck card status and reach labels are 12px (were ~11).
- **Menu trigger shows an X while open.**
- **`document.title` follows the language** (`LanguageProvider`, home only;
  `/yc` keeps its own). The static head stays English for crawlers.

### Link preview video (2026-11-10, branch `og-video`)

`og:video` points at `public/og-card.mp4` (1200 x 630, 6 s, H.264, no
audio, ~300 KB): the social card coming in (the sculpture settles, the
headline rises word by word). iMessage plays it inside the link bubble;
other apps fall back to `og:image`. `scripts/gen-og-card.mjs` renders both
files from one page, stepping the CSS animations frame by frame and
encoding with ffmpeg, so the PNG is the video's last frame. Known trade-off
in iMessage: a tap on the video plays it full screen, and only the caption
strip under it opens the site.

### Hierarchy pass (2026-12-01, branch `hierarchy`)

From a review against Sinton's "how to spot a vibe-coded website" list.
Measured at 1440 x 900 before: seven elements between 64 and 80px (stat
figures at 80 were bigger than the 74px h1, the statement 67, section
titles 40 or 64, the client wall's h2 at 16). Mike asked for the type and
CTA fixes, rhythm and technical; section order and images stay as they are.

- **Type scale, five levels** (`globals.css`, line heights in the tokens):
  hero 42/74 (h1 and the closing line only), section 34/48 (every h2),
  statement 28/40, numeral 32/44, subhead 20/25 (every h3: service rows,
  deck cards, project caption, stat labels), then Tailwind's lg/base/sm/xs.
  Each is a rem clamp with a small vw term, so zoom and the reader's font
  size still scale it. `text-wrap: balance` on h1-h3, `pretty` on copy.
  The statement column narrowed to 52rem for the smaller size.
- **Italic accent only in the closing line**: the `*` markers left the
  section headings in both dictionaries; stat figures are upright.
- **Client wall heading** is an `Eyebrow` rendered as h2 (a label, not a
  16px title).
- **One CTA**: "Let's grab a coffee" / "Tomemos un café" (`nav.cta`), a
  mailto with the subject filled in (`ctaHref(t.nav.ctaSubject)` in
  `lib/site.ts`) in nav, menu, hero, closing and /yc. `services.cta`,
  `closing.cta` and `yc.cta` were removed, and so was the mid-page "Let's
  talk" button under "What drives me".
- **Rhythm tokens**: `py-section` (80 to 128px) on every section,
  `py-section-tight` on the credentials strip, `mb-heading` between a
  title and its content. `cn` knows them as spacing values.
- **Head**: canonical link and a `ProfilePage` / `Person` JSON-LD block.
- **Visual pass on the live deploy** (same day): "What I build with" lost
  its forced line break (it split "What I / build with" on phones), the
  section token's floor dropped from 96 to 80px (stats to logo wall left a
  third of a phone screen empty), and stat source marks shrank to label
  size (14px, 16px from `tab`) so the figure leads.
- Mobile vitals (393 x 657, CPU x4, throttled network, median of 3):
  LCP 1.5 s, CLS 0.016, TBT 155 ms, the same as production before.
- **Content review (2026-12-02, Mike)**: the deck cards lost their product
  `status` line (field deleted from `JourneyCard`); "As an engineer" lost the
  Softtek OCR / Moneypool line and "As a lifelong learner" the PMI-PMP line,
  each replaced by a plain sentence; the "Products shipped this year" stat
  is gone. Every featured project was rewritten shorter in `portfolio`
  (branch `content-review` there) and re-imported. Kodda is titled "Kodda"
  (not "+Studio"), role Co-founder, years `2020 – 2025` (Mike, 2026-12-02; the CV says Jan 2026), and no longer
  claims a 6-person team. `Project.year` is a string now so a span fits.
- **Stats are three strengths** (Mike picked option A, 2026-12-02):
  8,000+ people used Kodda, 30+ people he worked alongside, 400+ people in
  +Studio's first months. "5 years building Kodda" and "3 communities" left
  (numbers for their own sake; the communities live in the learner row).

### DataMeter (2026-12-26, branch `datameter`)

Mike's iPhone app and its website, as one project (14 featured), right after
its sibling AIMeter. 1.0.0 was in App Store review that day, so the copy says
"Coming soon to the App Store" and the only link is the product site. When it
is released, `https://apps.apple.com/app/id6852193510` goes in P's `link` and
the last sentence changes. Do not link the repo (private) or name or show the
carrier. The pictures are 1440x900 compositions of its English images plus a
capture of the site; the figures in them are sample data. They are blue
(#0071D1), the product's color: Mike saw the terracotta App Store set live
and asked for blue the same day. Do not go back to `docs/store/`. Browsers
keep images for 7 days (`firebase.json`), so a picture that changes after it
was live needs a new file name: hence `datameter-blue-*`.

### Meanwhile (2026-12-19, branch `meanwhile`)

Mike's iPhone app joined the projects (13 featured). He wants it on
midflight's left with midflight still centred on load, so it is the last
entry of `FEATURED` (the carousel loops). Mike wants the copy
to say it is available (2026-12-19, relayed by the Meanwhile session) while
1.0.0 is still in App Store review, so the only link is the product site;
when it is released the App Store URL goes in P's `link`, as in AIMeter.
The website shot (`meanwhile-hero`) is left out because it reads "Coming
soon to the App Store".

2026-12-20: Mike said the first pictures and text had nothing to do with
what the app does. They showed 2.0.0 (a sun counting days in a row, a sky,
a landscape), which is not out. Replaced with real 1.0.0 captures (focus,
limit, ask, today, history) and copy about what 1.0.0 does. Do not mention
streaks, days in a row, a sky, a landscape, points or rankings until 2.0.0
ships; the Meanwhile session will send new pictures then. App names in the
pictures (Blorvi, Plumvia...) are invented on purpose: keep them.

2026-12-21: 1.0.0 is on the App Store. P's `link` holds the store URL with
no country (`apps.apple.com/app/...`), so Apple sends each visitor to their
own store; the product site stays in `website`. `ProjectLinks` labels any
`apps.apple.com` link "App Store" instead of "Visit live site" (AIMeter too).
2.0.0 is in review: leave it out of the copy until it ships.

2026-12-23: 2.0.0 is on the App Store, so the two limits above are over:
days in a row, the sun, the sky and strict mode are in the pictures and the
copy now (7 images: focus, days, limit, ask, today, strict, history). Still
out: points, rankings, real app names and widgets. The pictures are the
English set in both languages; a Spanish set exists (without `ask`) in
`meanwhile/build/portfolio/2.0.0/es/`.

### Statement held by CSS sticky (2026-12-19, branch `meanwhile`)

From Mike's iPhone recording (Chrome): the statement scrolled about 120px
past its stop, then snapped back down when the pin caught. iOS had measured
the page at one height and settled its toolbars at another; GSAP ignores
height changes under 25% (and `ignoreMobileResize` asks it to), so the pin's
start and its frozen height were stale.

- The statement is a `sticky top-0` stage in a taller track (a spacer of
  120svh, 180svh from `md`); no JS pin below the deck's `row` tier.
- `useWordReveal` and the stack tier of `useCardFan` read live rects
  (`stageProgress`, `stackApproach`); ScrollTrigger only says when to look.
- `e2e/phone.spec.ts` shrinks the viewport 852 to 730 after load and fails
  if the statement ever moves down while the page scrolls down.

### Deck back is a photograph (2026-10-31, main)

The joined back of the three deck cards is now `public/art/deck-back.webp`
(2130 × 928): a CC0 Louvre photograph of the *Winged Victory of Samothrace*
on the Daru staircase (statue and prow centred, so the middle card carries
the figure and the side cards the columns) under the hero treatment, baked by
`scripts/gen-deck-back.mjs` with sharp (grayscale, contrast, multiply under
the ember/blood/char radial, orange screen glow on the figures, soft
vignette). Mike asked for a sculpture in place of the mountain SVG (deleted
along with its generator) and picked the Victory from a sheet of twelve
treated candidates; a Psyche shot was tried first and sank into the red,
because photos on bright gallery walls do not survive the multiply, while
dark-background photos do. The slicing (`background-size: 300% 100%`,
`background-position: index * 50%`) is unchanged; the file is rendered at
the triptych's exact 2.3:1 so the stretch is 1:1.

### Alternative landing at /yc (2026-10-30, main)

A second page after the one-page "backed by YC" landings (useboom.ai/yc):
`src/components/yc/`. `App.tsx` renders `YcPage` when `location.pathname`
is `/yc` (Firebase rewrites every path to `index.html`; the home is untouched).
The badge is a real 3D object (`src/components/yc/lanyard/`, three.js
0.187, loaded with a dynamic import so the home never pays its ~590 KB):
`physics.ts` is a port of Boom's model with their constants (read from their
bundle, rewritten here): a 5-node cable from a fixed anchor with node inverse
mass 20, 1/960 s substeps and 2 solver iterations; segments only pull, with a
force `hold·tanh(stiffness·x/hold) + spring·x + bandDamping·max(0, rate)`
turned into an impulse and clamped per step; a rigid card (mass 1, plate
inertia); the grab pins the grabbed point rigidly and holds the orientation at
grab time (grip 40, damping 6); a yaw controller (30, 3) turns the card for a
tap with a 9 rad/s kick; a tap on a turned card turns it back the way it
came (front, back, front, never winding up: Mike, 2026-10-31); on load the rope and card
are stacked above the anchor and fall until the cable catches them; drags: linear 0.25·16^d, angular 0.5·12^d, air 0.15
across the face, broadside 0.5 along its normal, node drag 2; `textures.ts`
paints both faces and the strap on canvases: front = the white Y lifted out
of the official lockup (`ycombinator-orange.png`), "Y Combinator", the
batch pill and a white strip with the Kodda wordmark tinted ink; back =
Mike's portrait in a circle, "Mike Alvarado" and "Engineer & Founder" under it; `scene.ts` builds the extruded rounded card (1.6 × 2.25, corner 0.117, slot
0.34 × 0.07 at 0.13 from the top, ring at 0.055, rope tie 0.095 above it),
the two face planes at ±0.0166 with a grain normal map, silver ring and
clip (plate + torus), a Catmull-Rom ribbon rebuilt every frame through the
rope nodes with a 4-vertex rounded profile, twist, taper and a woven normal
map plus sheen, Boom's dark eight-panel room baked by PMREM, neutral tone
mapping, raycast grab/drag, tap-to-flip (<450 ms, <6 px), overhang canvas,
and pauses when calm or off-screen. `LanyardBadge.tsx` wraps it with a
`role="img"` stage and a visually hidden "Turn the badge over" button
(`aria-pressed`) so keyboard users can flip it, and only imports the scene
once the stage is within a viewport (IntersectionObserver, `rootMargin`
100%). The same badge replaced the tilted contact card at the bottom of the
home (`Founders.tsx`), alone under the heading: the contact links and the
"Drag the badge" hint were dropped from the home on 2026-11-01 (Mike; the
links stay in the closing card and footer, the hint on `/yc`;
`FounderCard`/`FounderLinks` stay exported but unused); the stage spans the whole section width (negative inset margins) and
the drag target is clamped to the frame less the card, after a dragged
badge was cut off at the edge of a 48rem stage (Mike, 2026-10-31). The first CSS version
(`motion` drag + `rotateY`) was replaced on the same day after reading
Boom's implementation. Analysis of theirs: `scratchpad/boom` (not in repo). Below: `ScrollStatement` with its new optional `text` prop
(`t.yc.statement`), one paragraph, three facts (batch S21, founded 2020,
Kodda on YC) and the contact CTA. Copy lives under `yc` in the dictionary.
Covered by `lanyard/physics.test.ts` (rest layout, cable never stretches,
flip reaches π, back to 0, π again) and `e2e/yc.spec.ts` (keyboard flip, link, axe, no
horizontal scroll at 390).

### Responsive and reuse pass (2026-10-29, main)

Full-page review at 1440 / 1024 / 834 / 768 / 390 in both languages, axe at
three widths plus inside the overlay. Findings and fixes:

- **Three UI primitives** in `src/components/ui/` now carry what five
  sections and the nav had copied by hand: `SectionHeading` (display title
  with the glow + optional sub, `reveal` marks both or only the sub for
  `useRevealOnScroll`, `headingWrapperRef` for the showcase ghost),
  `Button` (`solid` cream pill / `ghost` hairline pill, `<a>` with `href`,
  `<button>` otherwise) and `Eyebrow` (12px tracked uppercase in cream/55).
  Nav, mobile menu, services, closing and the overlay back button all use
  `Button`; the showcase, stats source and overlay kicker use `Eyebrow`.
- **Services between tab and nav (810–900px)** were three cramped columns;
  the title column is 26% there (34% from nav) and the image 38% (44%).
  The mobile toggle grew to 40px for touch.
- **Stacked showcase runs two columns at every width below tab** (flex-wrap
  with `basis-[calc(50%-0.5rem)]`, `-0.75rem` from 640px). On a phone the
  caption is eyebrow + title only; the pills and links appear from 640px and
  live in the overlay below that (twelve full-width cards with full captions
  measured 5,818px at 390, seven screens; two-up compact is 1,619px. Mike,
  2026-10-31).
- **Credentials** are a centred inline run; each item carries its own
  trailing `|` so no wrapped line starts with a divider (the old clipping
  trick only worked left-aligned).
- **Hero sub** keeps `YC S21` together and wraps with `text-pretty`
  (the 390 build broke after "YC").
- **Overlay `<dl>`** had the tag pills as a bare `<div>`; axe flagged
  `definition-list` (serious). They are a `Stack` dt/dd group now.

### Numbers, people and community (2026-10-28, same branch)

Mike rejected the stats content (resume bullets: Zustand, OCR at the
register, A/B tests) and chose "people and community": 8,000+ people who
used Kodda, 30+ people he worked alongside, 5 years building Kodda
(2020–2026, CV), 3 communities he mentored in (FIRST 5133 regional
champions 2020, VantTec RoboBoat, Women in Technology, all on the CV), 4
products shipped in 2026. Softtek and Moneypool left this section; their
numbers stay in "As an engineer". Bodies are first person, no jargon.
Mike said no to a "4 Apple platforms" row.

### Mike's photographs (2026-10-28, same branch)

Mike supplied eleven photos. The portrait (white shirt, square crop) is
`public/art/portrait-mike.webp` on the contact card; `founder-mike.svg` and
the last `TODO(mike)` are gone. "What drives me" rows now carry
`images: ServiceImage[]` instead of one `image`: founder = the team in
black, leader = Mike from behind with the headset, engineer = the desk shot
cropped to the monitor, learner = a mosaic (run club large; rooftop class,
hackathon, FIRST, gym, studio, bass in a 3-up strip). The learner copy is
reframed around giving back to the community, which Mike called a critical
part of his life. Crops are 16:9 (1600×900 lead, 800×450 strip) in
`public/art/photos/`, made with sharp from his originals. `useServiceRow`
scales every `[data-thumb]` with a small stagger; the mobile accordion panel
allows 80rem when a row has a mosaic.

### Copy revision after Mike's review (2026-10-27, same branch)

Mike reviewed the YC refresh and redirected the voice from "founder who
ships" to "technology that makes life easier for everyone". What changed:

- **Hero**: "Technology that makes / life easier for everyone." (ES
  "Tecnología que hace / la vida más fácil para todos."), sub names him as
  engineer and founder (Kodda, YC S21). The "8,000th user" line is gone.
- **Statement**: Mike's own paragraph (fascination with technology; Kodda as
  a YC-backed startup; build with purpose, adapt, people at the center), 44
  words so the pinned reveal keeps its length.
- **Deck → "What I build with"**: three kinds of technology instead of three
  products: Native apps (silver), Web & cloud (red), AI & engines (charcoal).
  The `status` line now lists the products that prove each one.
- **Services → "What drives me"**: four rows in Mike's words (As a founder /
  leader / engineer / lifelong learner); the first item is the belief, the
  rest is evidence. Section id is `about`, nav label About / Sobre mí; the
  deck's id is `tech`, label Tech / Tecnología. `SECTION_IDS` updated.
- **Kodda numbers**: the "6-person team" claim was wrong (the company was 23
  people) and Mike does not want a headcount. The stat is now "30+ people I
  worked alongside" with his line about learning from them and helping their
  careers. Stats gained a heading, "Numbers, and what's behind them".
- **Marks**: official files replace the typographic ones for Softtek,
  Moneypool, Tec de Monterrey (site header lockup), FIRST (primary logo with
  the knockouts set to black so the icon keeps its shape in one colour),
  Transpais and Cáritas de Monterrey (JPEG → luminance-to-alpha → cream).
  Kodda +Studio (same company as Kodda) and Campus Accesible were dropped.
  VantTec (GitHub avatar, luminance-to-alpha) and Women in Tech (logo from
  women-in-tech.org, recoloured) followed on 2026-10-29, so every mark on
  the wall is official. 37 files in `public/art/marks`.
- **Closing** is full-bleed (no inset, no rounded shell, `min-h-svh`) so the
  page ends edge to edge at the bottom; the hero keeps its shell.
- Social card re-rendered with the new hero line.

### YC refresh (2026-10-27) — founder positioning, new products, marks

Branch `yc-refresh`. The design, hooks and motion are untouched; what changed
is what the site says and the assets it says it with.

- **Positioning**: the site read as an agency (Services, "Build your vision
  with me", a deck qualifying a prospect). It now reads as a technical founder
  who is building: hero "From first commit / to the 8,000th user." with name,
  Kodda (YC S21) and the two products in flight; the statement tells the
  Kodda → YC → CTO → CEO → solo-with-agents story in 40 words.
- **Journey deck → "What I'm building now"**: midflight (silver), preride
  (red), AIMeter (charcoal). `JourneyCard` gained a `status` line (mono,
  uppercase) read from each repository on 2026-10-27; refresh it by hand.
- **Services → "How I ship"**: six layers (native, web, backend & cloud,
  engines & math, AI & agents, leadership), every item evidenced by a repo or
  the CV. CTA is "Let's talk". Thumbnails are AIMeter, Mediterra, midflight,
  preride, midflight graph, YC.
- **Nav**: `now` joined `SECTION_IDS` (JourneyCards carries `id="now"`);
  labels are Now / How I ship / Work. e2e and `useLanguage.test` updated.
- **Projects**: 15 (was 11), 10 featured in this order: midflight, aiMeter,
  preride, vitrina, mediterra, koddaStudio, hazloFacil, apex, lightcycleArena,
  reactPractice. New in `portfolio`: midflight, preride, hazloFacil, siteLog;
  rewritten: aiMeter (4.3.4, four platforms, three providers), lightcycleArena
  (three.js cockpit), vitrina (0.4.1), mediterra (shop + cart), koddaStudio
  (8,000+ and the +Studio 30→400 figure both, dated). `Project.links` gained
  `site` (P's `website`), rendered as "Product site" in the overlay.
- **Marks** (`public/art/marks/`, 39 files): official ones recoloured to cream
  from the organizations' own files (YC, Kodda, +Studio, KAOS, Mediterra, GSC,
  Apex, AIMeter); typographic ones set in the site's faces for organizations
  with no file in any repo (`kind: 'typographic'` in `clients.ts`, swap when
  official arrives); lockups for Mike's own products. SVGs bake `#EAE7E0`
  because `<img>` cannot inherit `currentColor`; opacity does the dimming.
  Text-based SVGs have their viewBox tightened to the measured text bbox
  (Playwright + `getBBox`) so they size like the raster marks.
- **Client wall and marquee** render the mark when a `Client` has one
  (`ClientWordmark`), text otherwise. Stats rows show the mark alone and keep
  the source name `sr-only`. A fifth stat (4 products shipped in 2026) is
  sourced from git, not the CV, and says so in `source`.
- **Head**: title "Mike Alvarado — Technical founder, YC S21", new
  description, `og:url`/`og:image` on mikealvaradol.web.app, `og-card.png`
  (1200×630) rendered from the hero treatment with the site's fonts
  (Playwright), `twitter:card` large image. The TODO(mike) in `index.html` is
  resolved; the only one left is the portrait.
- **Contact**: email stays `miguel_l06@hotmail.com` (Mike, 2026-10-27).
  Phone and WhatsApp left the closing card (they stay in the CV); LinkedIn
  took their place. The second GitHub account left the footer.
- **Node**: the unit suite needs Node 24 (`.nvmrc`); under Node 26 jsdom's
  `window.localStorage` is undefined and all 103 tests fail before any
  assertion. `nvm use` first.

## Blockers

- Times Now (display serif) is commercial → shipped Instrument Serif and logged
  the substitution; metrics differ slightly (Instrument is a touch narrower).
- Original photography (hero hands, closing statues) is Redo Media's → shipped
  CC0 photographs (StockSnap, recorded in NOTES.md) under the same measured
  red-orange treatment; nothing is copied or hotlinked from the reference.
- `npm outdated` cannot come back fully empty while eslint 9 / TS 6 holds stand
  (see Decision log); this is the documented §3.2 conflict-resolution outcome.

## Adding content

- **New project**: `src/data/projects.ts` is GENERATED. Add the project in the
  `portfolio` repo (an entry in `PROJECT_META` plus its block in BOTH
  `messages/en.json` and `messages/es.json`), then run `npm run import:content`.
  To feature it, add its `i18nKey` to `FEATURED` in
  `scripts/import-portfolio-content.mjs` — that array is also the carousel
  order. Repo links are filtered through `PUBLIC_REPOS` in the same script; a
  repo that is not listed there ships without a `repo` link on purpose.
  The overlay, hash-routing, pills, and captions pick the rest up automatically.
- **New UI string**: add the key to `src/i18n/types.ts`, then to BOTH `en.ts`
  and `es.ts` (the compiler enforces the second half), and read it via
  `useLanguage().t`.

## Scripts

| Script | What it gates |
|---|---|
| `npm run dev` / `build` / `preview` | Vite dev server / production build (`tsc -b` first) / serve build |
| `npm run lint` | ESLint flat config, `--max-warnings 0` |
| `npm run typecheck` | `tsc --noEmit` on the app project |
| `npm run test` / `test:watch` / `test:cov` | Vitest (jsdom, GSAP/Lenis fakes); cov enforces 80% statements on hooks+lib |
| `npm run e2e` | Playwright: overflow sweep, Spanish per-section clipping at 390/430, language persistence, keyboard carousels, overlay focus, mobile menu (trap/Escape/outside-tap/no scroll lock), reduced motion, axe (en+es), self-check screenshots |
| `npm run check:layout` | Reports every grid utility in `src/` (must match the exception list above) |
| `npm run check:assets` | FAILS if `src/` imports from `/reference/` |
| `npm run import:content` | Regenerates `src/data/projects.ts` + `public/projects/*.webp` from the `portfolio` repo (`PORTFOLIO_DIR` env or argv[2] overrides its path); FAILS on any locale parity gap |
| `npm run verify` | lint → typecheck → test → check:layout → check:assets → build → e2e |

Node version: `.nvmrc` (24.19.0). GSAP ships under its standard no-charge
license (not MIT) — fine for this personal portfolio, noted in README.
