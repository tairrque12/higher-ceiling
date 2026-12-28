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
- [ ] **It passes the [plain test](#the-plain-test).**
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

## The plain test

Ten rules for every screen, component and form, from @gkurttech's "How to unslop your UI, part 1". Most are fixed by deleting.

| | Never | Instead |
|---|---|---|
| 1 | A thick colored stripe down the side of a card, row or panel | A uniform 1px hairline. Say the status inside the content |
| 2 | Gray helper text under every title, field and button | Let the label speak. Keep a line only for a real limit, risk or privacy fact |
| 3 | A dialog on a dialog | One dialog. The next step happens inside it: inline, a dropdown, or a step that replaces the last |
| 4 | Slogans as navigation, section headings or buttons | Literal labels: `Files`, `Upload files`, `Shared folders` |
| 5 | Pills on every tab, and bordered cards inside a bordered box | Text tabs, and flat rows divided by space or a hairline. Review the first draft and strip it |
| 6 | A bright badge on every row | Normal status in quiet text. Color only for what needs attention: `Delayed`, `Failed`, `Action required` |
| 7 | Pictures or data that push fields and buttons down as they load | Reserve the shape first, with an aspect ratio or a fixed height |
| 8 | A `View` button on every row | The whole row is the target, with a soft hover and a quiet `>` when it leads somewhere |
| 9 | A long phone form with the main button buried at the bottom | Keep the total and the main button in a bar fixed to the bottom, with the fields scrolling behind it |
| 10 | A generic gray skeleton | One skeleton per view, in the exact shape of what loads |

**How they meet the brand.** The logo's line of light, the lit door and the brass are drawn objects with a meaning, so they stay. The approved landing copy is a story, so rule 4 covers working pages, dashboards and forms, not that copy. Corners stay square.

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
