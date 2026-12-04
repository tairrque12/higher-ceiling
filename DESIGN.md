# Higher Ceiling — Design

Reconciled 3 Dec 2026 for `higherceiling.org`. Paper, type, and motion come from the RIQMIND system. The accent and the legal line follow Tairrque’s editorial mockup and the open Texas filing.

**Motto:** Think bigger. Dream bigger.

## Legal line

Form 202 and Form 1023-EZ are open. Public copy says **Founding Cohort · Austin, Texas**. Do not claim tax-exempt status, a deduction, or a filed determination. Do not mention JAG or an Army ethics review.

## Voice

Direct. Curious. Ambitious. Plain English, concrete specifics, equal standing for College, Skilled Trades, Military, and Direct-to-Work. Plain numbers: 1, 2, 3, 4. No leading zeros.

Never write: “Unlock your potential.” “Empower the next generation.” Savior or pity framing. Invented statistics, invented quotes, stock-photo language.

## Color

Warm paper carries the page. The masthead and hero calls to action are near-black ink (`#141311` with paper text `#F7F4EE` in light; paper `#EDE7DC` with ink text `#1B1917` in lamplight). Cobalt stays on the guide line below the hero and on the full-bleed cohort band. Aperture hairlines — the mark’s inner sightline, the active ruler, and the bridge — are monochrome ink. No gradients, glass, glow, or a third hue. Pathways are not color-coded.

### Paper (light)

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#F7F4EE` | Canvas. Never pure white |
| `--fg` | `#1B1917` | Headlines and wordmark |
| `--reading` | `#2B2723` | Serif body |
| `--muted` | `#625B51` | Secondary meta, 6.10:1 on paper |
| `--line` | `#E4DED3` | Hairlines |
| `--input` | `#8A8174` | Control borders, 3.50:1 |
| `--cobalt` | `#0C23C7` | Accent. 9.19:1 on paper |
| `--on-cobalt` | `#F7F4EE` | Type on cobalt fills, 9.19:1 |

### Lamplight (dark)

Warm charcoal, never pure black. Follows `prefers-color-scheme`, then `localStorage` key `hc-theme`, then `?theme=light|dark`.

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#1B1917` | Canvas |
| `--fg` | `#EDE7DC` | Headlines, 14.24:1 |
| `--reading` | `#DED7CB` | Body |
| `--muted` | `#A39A8D` | Meta, 6.31:1 |
| `--line` | `#2F2B27` | Hairlines |
| `--input` | `#7D7568` | Control borders |
| `--cobalt` | `#9AABFF` | Bright periwinkle. 8.05:1 on charcoal |
| `--on-cobalt` | `#1B1917` | Type on the periwinkle button |

The conversion band stays `#0C23C7` in both modes, with `#F7F4EE` type. In Lamplight a 1px `#9AABFF` rule marks the band edges (4.63:1 on the cobalt). Deep cobalt `#0C23C7` is not used as small text or as a button fill on charcoal (1.74:1 against the canvas).

Grain: fractal noise, opacity 0.05 paper / 0.07 lamplight. Static when motion is paused.

## Type

Self-hosted, SIL Open Font License, no runtime CDN.

| Role | Family |
|---|---|
| Wordmark, headlines, body, buttons | Source Serif 4 |
| Pause, theme, form controls | Geist |
| Eyebrows, captions, colophon labels | Geist Mono |

Headlines are serif 600, tight tracking (about −0.03em), optical size pinned high. Uppercase is for mono labels only, via `text-transform`, not for headings or buttons. Numbers are tabular.

## Page spine

1. **Masthead.** Aperture mark and tracked “Higher Ceiling.” “Explore Paths” and “How It Works.” Quiet theme toggle. “Join the Founding List →” in near-black ink. Nearly full width, 1400px. No bar shadow, preloader, or popup. Targets at least 44×44px.
2. **Hero.** Static, in the first HTML. Eyebrow, the headline “See what's actually out there.”, a three-part deck, one ink button, then the Aperture: College, Skilled Trades, Military, and Direct-to-Work / Builder at equal standing. Drawn studies, not partner sites. Photographs from real visits replace them once Cohort 1 begins.
3. **Why now.** Three columns, then “Three steps. Built on reality.” A 1.5px cobalt line drops from “Why now” and turns into the timeline. Steps are 1 Inform, 2 Show, 3 Match. On a narrow screen the line stays vertical.
4. **Pathway cloud.** Below the hero, after first paint. See Motion.
5. **Ledger.** “Clarity you can act on.” Four hairline rows. Only Pilot 1 facts: 10–12 rising seniors, August–November, 12–14 Saturday mornings, 4 practitioners across 4 pathways, 2–3 group site visits, a week 14 outcome per pathway.
6. **Cohort band.** Full-bleed cobalt. Role, full name, email, city / state. “Count Me In.” Confirmation says what happens next and points back to hello@higherceiling.org.
7. **Founder.** “Why I’m building Higher Ceiling,” signed Tairrque Baker · Founder, with a typographic portrait slot until a real photograph exists.
8. **Colophon.** `[ Colophon ]`, contact, cohort line, pathways, type.

## Motion

- Durations stay under 600ms. Easing `cubic-bezier(0.2, 0, 0, 1)`.
- Pause is a labeled pill, persisted in `localStorage` key `hc-motion` (`off` / `on`). The class `hc-paused` is set before first paint.
- `prefers-reduced-motion`, `?motion=reduce`, `saveData`, device memory under 4GB, or no WebGL2 selects **Tier C**: a static cobalt stipple, no WebGL fetch.
- Otherwise the cortex chunk loads after `window` `load` and idle. It is not on the hero path. Tier A is a fine pointer and at least 6 cores. Tier B is everything else that can run WebGL2.
- Scroll through the section expands the cloud, then resolves it into “Think bigger. Dream bigger.” The section does not add empty scroll height. `?capture=1` holds the rest pose for screenshots.
- The mesh is the CC0 BOLD5000 cortex. See `public/brain/CREDITS.md`. Words are pathway names and the work of the fellowship. No invented quotes.

## Form

`POST /api/interest` (`functions/api/interest.ts`) checks role, name, email, and city. A honeypot named `company` is dropped. Optional KV binding `INTEREST` stores the note. The same route answers in `vite` dev and preview so a static preview can confirm. The confirmation is the next human step, not a claim that a letter has already been sent.

## Ship bar

- Text contrast at least 4.5:1. Control boundaries at least 3:1. Both themes.
- No horizontal overflow from 320px up. Keyboard focus is a 2px cobalt ring (cream on the cobalt band).
- `npm run build` typechecks, rejects banned copy and leading zeros, and prerenders the hero into `dist/index.html`.
- Share card: `public/og-image.png`, 1200×630, `summary_large_image`.
