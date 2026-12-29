# Higher Ceiling design system

The one source of truth for how Higher Ceiling looks and behaves. It describes the live site (`/`, `/join/`, `/#sign`, the screens after signing, `/privacy/`, `404.html`) and it sets the rules for every page and dashboard that comes next.

The tokens live in `src/launch/launch.css`, in the first block. `src/launch/design.test.ts` runs in `npm run build` and fails when the stylesheet breaks the rules marked ⚙ below.

`src/site` and `src/join` still wear an earlier look and are not published. They move to this system before they reopen. Don't copy from them.

---

## Agent and PR checklist

Read this before writing any interface code. Every pull request that changes the interface must pass every line.

- [ ] **Tokens only.** Color, space, type and control sizes come from the custom properties in `launch.css`. If a value is missing, add a token here first.
- [ ] **Space is on the scale** ⚙: `4 8 12 16 24 32 40 48 64 80 96 128`. No 5, 10, 14, 18, 20 or 22.
- [ ] **Type uses a role** ⚙. Nothing people read is under `14px`.
- [ ] **Touch targets are at least `44 × 44px`**, inline links included.
- [ ] **Contrast is WCAG AA**: 4.5:1 for text, 3:1 for large text and interface parts. Over the picture of the room, measure the drawn page at its brightest point, with the form filled in, because each answer lets in more light. The token values alone prove nothing there.
- [ ] **Focus is always visible.** Every control shows its ring on `:focus-visible`. Tab order follows reading order, and a field comes before any button inside it ⚙.
- [ ] **One field pattern, one error pattern** ⚙: label inside the field, red line and message on error, red line still showing while the field has focus.
- [ ] **Reduced motion tells the whole story.** Nothing is lost, hidden or late when motion is off or paused.
- [ ] **No sideways scroll** from 360 to 1920px: `scrollWidth === innerWidth`.
- [ ] **Page breakpoints are 640, 1024 and 1440** ⚙.
- [ ] **It follows the [shared design rules](#shared-design-rules).** Approved choices in this file take precedence where they conflict.
- [ ] **Copy follows the rules** in [Words](#words). Approved copy is not edited without Tairrque's say-so.
- [ ] **Screenshots in the pull request**: 1440×900, 768×1024 and 390×844, before and after.
- [ ] **`npm run build` passes.** Nobody merges their own pull request without review.

---

## The idea

**You were never the limit. The room was.**

You stand in a small dark room with a low ceiling, looking at a closed door with light around it. Scrolling walks you closer and the door opens a little. You sign it. It swings open into a tall room full of daylight.

- **The door** is what a guide opens. **The high ceiling** is what a student finds. **Light** is exposure: it grows as someone sees more.
- Say it with the building only: door, room, ceiling, light, wall. No roads, mountains, targets or journeys.
- **Light is elevation.** Things that matter are lit. There are no cards floating on gray shadows.
- Square corners. Hairlines. Real materials: painted wood, brass, plaster, timber.

New pages are other rooms in the same building. They use the same materials and type. They don't each need a door.

## What this is built on

| Borrowed from | What we take |
|---|---|
| Apple Human Interface Guidelines | Clear hierarchy, 44px targets, visible focus, content first |
| Fluent 2, Atlassian | Tokens named by job, one strict space scale |
| Material 3, Carbon, Ant Design | Breakpoints, column grids, table and form density |

Where they disagree, Apple's guidance wins, then the look described here.

---

## Color

Name a color by its job, not its hue.

| Token | Value | Job |
|---|---|---|
| `--night` | `#1f1b17` | The dark room: page, dialog and dashboard background |
| `--wall` | `#2c2b2d` | The painted wall, and the page behind the picture |
| `--daylight` | `#eadfcd` | The plaster of the tall room, after signing |
| `--light` | `#ffca75` | The way in: turning-point lines, links on dark, the mark, focus |
| `--glow` | `#fff3d6` | Signatures, and light at its brightest |
| `--text` | `#ffffff` | Text on dark |
| `--text-quiet` | `#d9d2c9` | Secondary text on dark |
| `--text-error` | `#ffd9c9` | Error messages on dark |
| `--text-day`, `--text-day-accent` | `#2b1d10`, `#7a4206` | Text and accent on daylight |
| `--field`, `--field-text`, `--field-label`, `--field-hint`, `--field-link` | `#fbf6ec`, `--night`, `#5b4c3f`, `#6d6056`, `#7a4a08` | Everything in a form field |
| `--error` | `#d1340f` | The line under a field that needs attention, and nothing else |
| `--hairline` | light at 28% | Dividing lines on dark |

- The pairs above are tested at AA ⚙.
- `--light` is an invitation, never decoration. If everything is amber, nothing is.
- Color never carries meaning alone. An error has a line and a message.
- The brass, wood and glow gradients are part of drawn objects. Leave them inside the component that draws them.
- One theme. Daylight is a place in the story, not a light mode.

## Type

| Family | Token | For |
|---|---|---|
| League Gothic, capitals | `--font-display` | Headlines, buttons, the mark. Tall letters for a higher ceiling |
| Hanken Grotesk | `--font-text` | Everything people read, and every form |
| Mrs Saint Delafield | `--font-hand` | Signatures only. Never a headline, never decoration |

**Reading roles**

| Role | Size | For |
|---|---|---|
| `--type-label` | 14px | Field labels, links inside fields. The floor |
| `--type-caption` | 16px | Small print, notes, footers |
| `--type-body` | 16px, 18px from 640 | Paragraphs |
| `--type-input` | 18px | What people type. Never under 16px, or phones zoom in |
| `--type-letter` | 18 to 24px, 16px on phones | The words after signing |
| `--type-lead` | 18 to 28px, 16 to 18px on phones | The paragraph under a headline |

**Display roles**

| Role | For |
|---|---|
| `--type-action`, `--type-action-small` | Buttons, header button, text actions |
| `--type-promise`, `--type-choice` | The line under the button, the list of choices |
| `--type-title`, `--type-section` | Page title, section title |
| `--type-turn` | The amber line a screen turns on |
| `--type-hero`, `--type-hero-turn`, `--type-hero-body`, `--type-say`, `--type-sign`, `--type-dialog` | Headlines fitted to the wall. Landing scene only |

- **Three voices on a screen, no more.** One headline (`--type-say`, white), one supporting line (`--type-turn`, amber when it is the turning point), and reading text (`--type-lead`, `--text-quiet`). Capitals are for the first two. Reading text is never set in capitals.
- **One starting line.** Headlines in a sequence begin at the same height and on the same left margin, so the eye never searches.
- **Words sit on something calm.** Where they cross a busy part of a picture, dim the picture behind them. Never outline or shadow the letters.
- Weights: `--weight-text` 450, `--weight-medium` 500, `--weight-strong` 650. League Gothic has one weight.
- Lines of reading text stay under about 66 characters.
- Lettering on an object (the plaque, the brass plate) is sized by the object, not by a role.

## Space

One scale: `--space-4`, `-8`, `-12`, `-16`, `-24`, `-32`, `-40`, `-48`, `-64`, `-80`, `-96`, `-128`.

| Distance | Use |
|---|---|
| 4 to 8 | Inside one thing: label to value, field to field in a short form |
| 12 to 16 | Between related things |
| 24 to 32 | Between groups |
| 48 to 128 | Between sections |

Between two steps, `clamp()` may slide from one token to another. Lines and light edges are strokes (`--stroke-1`, `-2`, `-3`), not space.

## Layout

| | Phone | Tablet | Desktop | Wide |
|---|---|---|---|---|
| From | 0 | 640px | 1024px | 1440px |
| Columns | 4 | 8 | 12 | 12 |
| Page gutter `--gut` | 24px | 32px | 64px | 80px |
| Column gap | 16px | 24px | 24px | 32px |

Write styles for the phone first and add with `min-width`. Test at 360, 390, 768, 1024, 1280, 1440 and 1920. On phones also test short: 390 × 664 and 393 × 710 are what is left once Safari shows its bars.

**The landing scene is the exception.** The room is a picture and the words are fitted to it, so its rules ask about the shape and height of the screen. They sit in one block at the end of `launch.css`, headed ART DIRECTION. Never copy a query from there into a page.

---

## Components

**Button** (`.btn` with a `.leaf` inside). The big door made small: shut, light all the way round, brass knob, right-hand hinge. It opens as you reach for it. "Sign the door" opens a little more with each answer. `.btn.quiet` is the secondary button with less light. `.btn.small` is for the header. One primary button on a screen. In a phone form it fills the column. 72px tall on desktop, never under 44px.

**Field** (`.field`). A warm off-white box with square corners. The label sits inside at the top left, 14px. It fills its column. Focus is a 3px amber ring with a soft glow. A link inside the field sits at the top right and comes after the input in the code.

**Field error.** `aria-invalid="true"` on the input, a 5px `--error` line along the bottom inside edge, and a message under the field tied to it with `aria-describedby`. The line stays while the field has focus, and the ring sits outside it. On submit, focus moves to the first field that needs attention. The message says what to do: "Enter your email address."

**Status.** A result is announced with `role="status"`, a failure with `role="alert"`. A failure never clears what someone typed, and says how to reach us.

**Dialog.** Full screen on `--night`. Choices are full-width rows divided by hairlines, and the whole row is the target. A brass knob marks the one chosen. On phones the button stays in a bar at the bottom. Close is at the top right. Focus goes in, stays in and comes back.

**Header mark.** HIGHER over CEILING beside a line of light. It always links home.

**Footer.** A `<footer>` with the privacy link. On its own page it also carries our address and the motion control.

**Brass.** The plaque on the first door and the plate on the signed one. Only for a name, a job or an invitation on a door.

## Forms

- Ask for the least. The signup form is four fields.
- Say what happens next, beside the button.
- Form areas carry `ph-no-capture`. What people type never reaches analytics.
- Show success only after the server has saved it.

## Motion

Slow and weighted, like a heavy door. Nothing bounces, spins or loops.

- Motion shows a change of place or state. It is never decoration.
- Interface changes take 0.25 to 0.75 seconds. The door opens in 3.6 seconds and the whole ending settles in about 6.5.
- Anything longer than a second can be skipped with a tap or a key.
- Scrolling is never taken over.
- One scene for each screen of scrolling, so every swipe brings something new.

## Feel

Everything a person touches answers within a tenth of a second, and the answer is always the door, the light or the pen.

- Return moves to the next field and sends from the last one (`keys.ts`). Every form uses it.
- An answer lands when the visitor leaves the field: light runs along its lower edge and the door brightens.
- A press on the big door makes it give a little, with light round it (`stage.lean`).
- Signing too early pushes against the lock, settles, then goes to what is missing. Nothing shakes from side to side.
- A signature drawn by hand is finer when the pen is quick and fuller when it is slow.
- The poster is handed over when the visitor reaches it, and the download button says it has started.
- No sound. No effect waits for vibration, because iPhones don't have it.
- `prefers-reduced-motion`, the pause control and `?motion=reduce` all give the same story, still.

## Pictures

- The room is rendered in Blender by `scripts/door/scene.py`. Its camera path is in `src/launch/shots.json`, and the browser uses the same numbers to pin names to the door. After a change: render, run `scripts/door/pack.py`, and use a new version folder.
- No stock people and no generated people. When there are real students and guides, use real photographs, with consent.
- No headshot of the founder. They sign the door like everyone else.

## Words

- Plain and direct. No pity and no saviors. Students are capable, and the room was the limit.
- No invented numbers, quotes, names or signup counts.
- No city or state on the landing page or in shared components.
- `info@higherceiling.org` is the only contact address.
- Never claim a tax status or that gifts are deductible.
- Someone who signs has expressed interest. They are not a guide yet. The poster says "My name's on the door."
- `src/launch/content.ts` is approved wording. `scripts/check-copy.mjs` guards the rest.

---

## How the shared rules meet this brand

The [shared design rules](#shared-design-rules) at the end of this file replace the earlier ten-rule list from @gkurttech's "How to unslop your UI, part 1". Apply them to new and changed work. Don't restyle existing approved screens just to satisfy a rule.

**How they meet the brand.** The logo's line of light, the lit door and the brass are drawn objects with a meaning, so they stay. The approved landing copy is a story, so the shared rule on plain copy covers working pages, dashboards and forms, not that copy. Corners stay square.

Where an approved choice in this file conflicts with a shared rule, the approved choice takes precedence:

- **Palette.** The Color table stays, including `--daylight` (`#eadfcd`), the plaster of the tall room.
- **Type.** League Gothic, Hanken Grotesk and Mrs Saint Delafield stay, with the roles in Type. Display lines on the landing scene are fitted to the wall.
- **Locked copy.** Approved wording in `src/launch/content.ts` stays, including story headlines and labels such as "Sign the door". Approved copy is not edited without Tairrque's say-so.
- **Drawn objects.** Brass, wood and glow gradients stay inside the components that draw them. The door button keeps its light. Cards stay `--wall` with a 1px hairline, square corners and no shadow.
- **Motion.** The landing scene, the door, and the timings in Motion stay. Shared motion timings apply to ordinary interface work this file does not already specify.

---

## Future pages and dashboards

Chapter, guide and student pages are workrooms. The type, color and components stay the same. The drama stays on the landing page: no rendered room, no pinned scrolling, no display type over 40px.

**Frame**

| | Under 1024px | From 1024px | From 1440px |
|---|---|---|---|
| Sidebar | Closed, opens as a full-screen dialog | 256px, fixed | 256px, fixed |
| Top bar | 64px | 64px | 64px |
| Content padding | 24px, 32px from 640 | 32px | 40px |
| Content width | Full | Full | Up to 1200px |

The sidebar is on `--night` with a hairline on its right. The current page is shown with `--light` text on `--wall` and `aria-current="page"`. Rows are 44px tall with 16px side padding.

**Cards.** 1 column on phones, 2 from 640, 3 from 1024, 4 from 1440. Gap 16px on phones and 24px above. Padding 24px. A card is `--wall` with a 1px hairline, square corners and no shadow. One action per card.

**Tables.** Rows are 48px, or 40px when dense and used with a mouse. The controls inside still get a 44px target. Cells have 16px side padding, headers are 14px strong in `--text-quiet`, and a hairline divides rows. Numbers align right with tabular figures. Below 640px each row becomes a labeled card, so nothing scrolls sideways.

**Forms.** One column, up to 640px wide. Two columns from 1024px only for short pairs such as city and state. Fields 8px apart, groups 32px apart. The button is at the end, on the left.

**Charts.** One line of light on `--night`. Label lines directly. Never show a number without its date and source.

**Empty, loading and error.** Empty says what will be here and gives the one action that fills it. Loading keeps the layout still. An error says what happened and what to do.

**Privacy.** Names, contact details and anything about a student carry `ph-no-capture` and are never put in a web address.

## Shared design rules

Follow these on every screen, component, and form. This project's approved brand choices (palette, type, logo, locked copy) win when they conflict. Don't restyle existing approved screens just to satisfy a rule; apply the rules to new and changed work, and flag conflicts in the PR instead of redesigning on your own.

### UI anti-slop checklist

1. **No colored left borders:** Never put thick colored vertical accent bars on the left edge of cards/rows; use clean, uniform `1px` neutral borders.
2. **Delete extra text:** Strip redundant gray explanatory helper text under modal titles, inputs, and buttons; let clear labels and controls speak for themselves.
3. **Never nest modals:** Never stack modals on modals; handle sub-flows inline via popovers, dropdowns, token pills, or in-place transitions.
4. **Write plain copy:** Replace cute/poetic marketing slogans in app navigation and buttons with direct, standard UI labels (`Files`, `Upload files`, `Storage`, `Backups`, `Shared folders`, `Deleted files`).
5. **Critique it, then delete more:** Remove redundant pill backgrounds on filter tabs and nested bordered cards inside bordered containers; use clean text tabs and flat whitespace-separated lists.
6. **Badges are for exceptions:** Render normal statuses (`Delivered`, `On time`) as plain muted text; reserve colored badges strictly for exceptions needing attention (`Delayed`, `Failed`).
7. **No layout shift:** Always pre-allocate explicit aspect ratios or fixed-height placeholders for images and async regions so inputs and CTAs never jump on load.
8. **Make the full row clickable:** Delete repetitive `View` buttons on list rows; make the entire row clickable with a subtle hover highlight and a quiet trailing chevron (`>`).
9. **Study real apps:** On mobile flows like checkout, pin the total and primary CTA in a sticky bottom bar/sheet while inputs scroll behind it, rather than burying the CTA at the bottom of a long form.
10. **Use one skeleton:** Match every loading skeleton to the exact geometry of the loaded UI (e.g., avatar circles + text lines for a message list), never generic mismatched blocks.
11. **No glows or gradients on cards:** Replace purple/pink card gradients and fuzzy outer glows with solid, high-contrast surfaces; reserve brand color for the primary CTA.
12. **Emoji are not icons:** Never use colorful emoji (`💰`, `⚙️`, `📊`) as UI navigation or list icons—use consistent monochrome line icons.
13. **No fake live dots:** Never put pulsing green "live" dots on future, static, or non-realtime items.
14. **No eyebrow pills:** Delete decorative pill eyebrows (`• POTTERY, REIMAGINED`) above headlines; let the heading stand on its own.
15. **Fix your scrollbar:** Hide or style clunky default gray OS scrollbars on clean lists/panels.
16. **Buttons name the action:** Replace vague `"Submit"`, `"OK"`, `"Confirm"` labels with exact verbs (`"Send invite"`, `"Create term"`, `"Archive class"`).
17. **Use fewer font sizes:** Constrain each card/view to ~3 disciplined type sizes instead of 6–7 arbitrary sizes.
18. **Avoid unusual characters:** Strip decorative typographic/legal symbols (`¶`, `§`) from normal UI headings and lists.
19. **Don't invent numbers:** Never pad dashboards with fake vanity stats (`"6,545+ Happy customers"`, `"7x Faster"`); show real, user-relevant data.
20. **Reuse components:** Use one consistent control type for equivalent inputs (e.g., all toggles for boolean settings—never mix toggles, checkboxes, dropdowns, and segmented controls).
21. **Don't draw your photos:** Use real photography for real-world items/listings, not generic vector sunset/mountain illustrations.
22. **Never use the sparkles icon:** Strip `✨` sparkle icons from AI action buttons (`Summarize`, `Improve`, `Shorten`); plain descriptive labels are cleaner.
23. **Write dates and numbers one way:** Standardize one date format and one currency/decimal format across every table and view.
24. **Use color only for meaning:** Keep non-status icons and normal labels neutral gray; reserve color strictly for items needing attention (e.g., `"Water today"`).
25. **Highlight rows on hover:** Every clickable table/list row needs a clear subtle hover background state.
26. **One primary button:** Limit each view or action group to one solid primary button; demote secondary actions (`Download`, `Duplicate`) to outline/secondary buttons.
27. **Delete AI buzzwords:** Cut `"seamlessly"`, `"unlock"`, `"effortless"`, `"game-changing"`, `"supercharge"`, `"elevate"`, `"cutting-edge"` from UI copy.
28. **Use fewer borders:** Replace nested card/value borders with whitespace, alignment, and subtle horizontal dividers.
29. **Keep every page/tab the same width:** Match max container widths across tabs (`Overview`, `Cards`, `Settings`) so switching tabs never jumps the layout.
30. **Align everything exactly:** Keep labels, inputs, and buttons flush on the same vertical alignment axis.
31. **Make it feel like one app:** Keep card anatomy, label weights, and button widths consistent across adjacent panels and screens.
32. **No toast for the obvious:** Don't fire `"Setting updated successfully"` toasts on instant visual toggles—the state change itself is the feedback.
33. **Say what went wrong:** Replace `"Oops! Something went wrong"` with the exact cause and next action (`"Your card expired in November. Pay with another card."` + `"Change card"`).
34. **Line up your numbers:** Right-align numeric/currency table columns (with `tabular-nums`) so decimals align vertically.
35. **No `->` arrows on standard buttons:** Remove typed/right arrows from normal buttons; use `↗` only for true external links opening a new page.
36. **Use words customers know:** Replace robotic/internal jargon (`"Initiate retrieval"`, `"Umbilical cable"`) with plain human words (`"Send home"`, `"Charger"`).
37. **No grid backgrounds:** Strip decorative gray graph-paper/grid patterns from landing pages; use clean solid backgrounds.
38. **Stop fading everything in:** Don't stagger-fade every heading and divider on page load; render content immediately.
39. **Number only real steps:** Reserve `01, 02, 03` strictly for sequential workflows (`How it works`), never static feature lists.
40. **Match nested corners:** Always match inner media/card corner radii concentrically to their outer container (`outer radius = inner radius + padding`).
41. **One strong visual anchor:** Give a card or page one dominant visual (a real image) and cut dense paragraphs down to the key facts and the action.
42. **Beige is the new AI slop:** Don't default to the generic beige-and-serif look every AI page shares. Commit to a palette that belongs to the brand.
43. **Keep filters in the URL:** Put search and filter state in the URL (`?dogs=yes&max=10km`) so views can be shared, bookmarked, and restored with Back.
44. **No separator characters:** Drop inline `|` and `•` separators between data points; use spacing and aligned columns instead.
45. **Don't squeeze text:** Size controls to their content so labels and descriptions have room to read without awkward wrapping.
46. **Put controls next to what they change:** Replace detached "Quick actions" boxes with actions placed beside the exact item they modify.
47. **Skip the greeting:** Replace "Good morning, Dave! Here's what's happening today." with a title that says what's on the page ("5 repairs today").
48. **Group related things:** Use tight spacing inside a group (label to input) and clearly larger spacing between groups, never one uniform gap everywhere.
49. **Change the default font and icons:** Choose a typeface and icon set with character that fits the brand instead of the stock defaults.
50. **Show logos, skip the names:** For instantly recognizable brands, a compact grid of logo buttons can replace rows of names plus "Connect" buttons. Keep accessible labels on each logo.

### Motion and interface craft

#### Motion & Easing
- **Animate by frequency:** No animation for keyboard shortcuts or actions used 100+ times/day; keep frequent hover and list navigation near-imperceptible. Save expressive motion for rare moments.
- **Use shared easing tokens:** Reuse existing project tokens; otherwise use `cubic-bezier(0.23, 1, 0.32, 1)` for entering/exiting, `cubic-bezier(0.77, 0, 0.175, 1)` for on-screen movement, and `cubic-bezier(0.32, 0.72, 0, 1)` for drawers. Never use `ease-in` on UI.
- **Keep UI motion under 300ms:** Button presses 100–160ms, tooltips/small popovers 125–200ms, dropdowns 150–250ms; modals and drawers may take 200–500ms. Exit along the entry path, slightly faster (e.g., enter 250ms, exit 200ms).
- **Press and enter subtly:** Give enabled pressables `:active` feedback of `scale(0.97)` over 160ms. Never enter from `scale(0)`; start at `scale(0.9–0.97)` with `opacity: 0`, using `0.98–0.99` for large modals and panels.
- **Anchor popovers to their trigger:** Set `transform-origin` at the trigger for popovers, dropdowns, menus, and tooltips; keep centered modals at `center`.
- **Default to springs without bounce:** Use `{ type: "spring", duration: 0.3, bounce: 0 }` by default; reserve bounce of `0.1–0.3` for momentum gestures and playful interactions.
- **Make motion interruptible:** Use transitions, not keyframes, for toggles, toasts, and other rapidly repeated actions; use springs that preserve velocity for gestures.
- **Track drags 1:1:** No transition while dragging; capture the pointer, carry release velocity into the settling spring, dismiss on a quick flick as well as distance, and add increasing resistance past boundaries.
- **Animate cheap properties:** Animate `transform` and `opacity` (accordion height is an exception); name exact transition properties, never `transition: all`. Stagger only infrequent group entrances by 30–80ms without blocking interaction.
- **Gate hover and reduce motion:** Apply hover effects only under `@media (hover: hover) and (pointer: fine)`. Under `prefers-reduced-motion`, replace movement with opacity cross-fades and disable parallax and looping decoration; handle Motion components with `MotionConfig` or `useReducedMotion()`.

#### Surfaces, Radius & Shadows
- **Concentric radii:** For evenly nested surfaces, outer radius = inner radius + padding + border width (e.g., 12px inner + 8px padding = 20px outer). Above 24px padding or with asymmetric padding, use each surface's own radius token.
- **Layered shadows for elevation:** Where a border would exist only to create depth, layered shadows are an alternative: `0 0 0 1px oklch(0 0 0 / 0.06), 0 1px 2px -1px oklch(0 0 0 / 0.06), 0 2px 4px oklch(0 0 0 / 0.04)`; in dark mode use `0 0 0 1px oklch(1 0 0 / 0.08)`. Pair with `border: 1px solid transparent` for forced-colors mode, and keep real borders on dividers, tables, selected states, and inputs (input boundaries need 3:1 contrast).
- **Outline content images:** Add a 1px inset outline (`outline-offset: -1px`) in pure black at 10% in light mode and pure white at 10% in dark mode; skip transparent logos and illustrations.
- **Group with spacing:** Keep related items closer than separate groups (e.g., 8px within a field group, 24px between groups). Align shared edges; align table text to the start and numeric columns to the end.
- **Contain overlay scrolling:** Set `overscroll-behavior: contain` on scrollable dialogs, drawers, menus, and side panels so scrolling past their end doesn't move the page behind.

#### Typography & Micro-Polish
- **Set type by role:** Use unitless line-height: display `1.1`, headings `1.2–1.3`, body `1.5–1.6`; text wrapping to 3+ lines needs at least `1.4`. Keep text under 18px at weight 400 or heavier.
- **Tune tracking:** Headings at 24px+ take `-0.01em` to `-0.02em`; small uppercase labels (≤14px) take `0.05em`; body stays at `0`.
- **Control line length and wrapping:** Cap long-form text at 60–75 characters (`max-width: 65ch`). Use `text-wrap: balance` for headings and short descriptions, `text-wrap: pretty` for paragraphs, and `overflow-wrap: break-word` for long URLs or IDs.
- **Stabilize numbers and prevent mobile zoom:** Use `font-variant-numeric: tabular-nums` for timers, counters, prices, and numeric columns, not prose. Set mobile inputs to at least 16px so iOS doesn't zoom on focus.
- **Align optically:** Start with 2px less padding on the icon side of a button (e.g., 16px text side, 14px icon side); nudge play triangles toward their point. Use `text-box: trim-both cap alphabetic` as a progressive enhancement to center text in buttons.
- **Match icons to text:** Use one SVG icon library per surface with `currentColor`; size inline icons at `1–1.25em`. Match rendered stroke to text: 1.5px at 400, 2px at 500–600, 2.5px at 700. Outline icons are default; filled icons mark active states.
- **Expand hit areas and show keyboard focus:** Expand small controls to 44×44px touch targets with a non-overlapping `::after` on the button or wrapping label (never the input itself). Give decorative overlays `pointer-events: none`. Use `:focus-visible` with `outline-offset: 2px`; never remove outlines without a visible replacement.

### Art direction and widget craft

#### Studio Art Direction (Concept & Originality)
- **Reject the 4 AI default looks:** (1) *The Paper Edition* (serif headline + one italic accent word + mono labels everywhere), (2) *The Launch Page* (black + purple glow + tilted screenshot), (3) *The Dashboard* (4 KPI cards with sparklines), (4) *The Dark Dev Tool*. If a design shares 3+ traits with one of these, go back to the concept.
- **Avoid the "don't be generic" overcorrection:** Don't fall into the cliché studio template (off-white, giant headline, numbered mono labels, header clock). Aim for **specific** to the brand/idea—minimal is only one route.
- **One signature move:** Give every flagship page or product one memorable interaction someone would actually describe to a friend. Fade-up on scroll and hover lift do not count.
- **Pass the Swap Test:** Put a competitor's logo on the page—if nothing feels off, the real idea never made it onto the page.

#### Tactile Widget & Material Craft
- **Glanceable before the numbers:** Design data widgets so a user reads the state visually before processing any digits (e.g., liquid fill gauges, segmented radial dials, lit vs. recessed LED cells, active vs. dimmed timeline paths).
- **Physical depth & purposeful texture:** Use subtle inner shadows/bevels for recessed tracks and unlit states, crisp specular highlights or restrained light emission for active states, and tactile micro-textures (tick marks, hatched/ribbed progress tracks) where they reinforce real-world clarity rather than flat boxes.
- **Unmistakable state snaps:** Distinguish active/in-progress states (sliding striped bars, live counting numerals) from completed states with a crisp visual snap (e.g., instant shift to solid Ready state).

### Always

- Text contrast at least 4.5:1, non-text UI at least 3:1, touch targets at least 44px.
- No staged stock photos, cluttered card grids, pop-ups before the reader has read anything, or animations that make people wait.
- Never invent stats, reviews, partners, awards, or testimonials.

### Design inspiration library

When you need a reference, browse the matching gallery. References never override the rules above or this project's approved design.

- **Visual design:** [Inspora](https://www.inspora.design/)
- **Creative inspiration:** [Cosmos](https://www.cosmos.so/)
- **UI components:** [Ingot UI](https://ingotui.com/)
- **Minimal websites:** [Siiimple](https://siiimple.com/)
- **Error pages:** [404s](https://404s.design/)
- **Design assets:** [Craftwork](https://craftwork.design/)
- **Social post design:** [posts.design](https://posts.design/)
- **Mobile websites:** [loadmo.re](https://loadmo.re/)
- **DESIGN.md files for AI agents:** [Refero Styles](https://styles.refero.design/)
- **Exceptional designs:** [Recent](https://recent.design/)
- **UI animation:** [60fps](https://60fps.design/)
- **Hero sections:** [Supahero](https://supahero.io/)
- **Navbars:** [Navbar Gallery](https://www.navbar.gallery/)
- **Ecommerce websites:** [Fold by Fold](https://www.foldbyfold.co/)
- **CTA designs:** [CTA.gallery](https://www.cta.gallery/)
- **Logos:** [LogoBook](https://logobook.com/)
- **Dashboards and user flows:** [Page Flows](https://pageflows.com/)
- **Design systems:** [The Component Gallery](https://component.gallery/)
- **Real-world UI patterns:** [Mobbin](https://mobbin.com/)

Sources: @gkurttech "How to unslop your UI" parts 1-5; emilkowalski/skills; jakubkrehel/skills; @tobiadonadon_. Inspiration library from @Abmankendrick.
