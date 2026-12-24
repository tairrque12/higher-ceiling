# Higher Ceiling design

Replaces the RIQMIND-derived system of 3 Dec 2026.

## The idea

**You start under a low ceiling, and the page opens it.** The mission is a physical event: panels carrying what holds a student down slide away, and the sun that comes through writes the answer on the wall. Any new page or feature should make sense in that room.

Two devices carry it. Everything else stays quiet.

1. **The room** (`src/site/room.ts`, `room-shader.ts`). One pinned WebGL scene. Light is computed, not drawn: sky light is the form factor of each opening, sun is traced back through the ceiling, and the wall lettering is cast by the openings. It draws only when something changes.
2. **Type that stands up** (`src/site/StandUp.tsx`, `type.ts`). Headlines fit their column, so moving Anybody's width axis from wide to narrow makes letters taller. EXPLORE, BUILD, LAND and STAY each get a higher ceiling than the last.

## Color

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#2b0712` | All text, header, footer |
| `--clay` | `#f14f34` | The room, 12th grade, Get involved |
| `--pink` | `#ff9cc2` | 10th grade |
| `--sun` | `#ffc02e` | 11th grade, the Apply button in the header |
| `--sky` | `#9ad8ff` | Open ceiling, first year out, the final call |
| `--glow` | `#fff0d2` | Sunlight on a surface |
| `--clay-deep` | `#a81f2a` | Form errors |

Flat fields, edge to edge. Ink on every field is at least 4.5:1 (tested). One theme.

## Type

Anybody (display, 800) and Atkinson Hyperlegible Next (text), both self-hosted under the SIL Open Font License. Sentence case, except the four stage names.

## People

Scale figures, seen from behind, looking at what's ahead. The mentor arrives with "Someone who stays" and is there from then on. Use real photographs once there are real students, with consent. Never stock or generated people.

## Voice

Plain and direct. No pity, no saviors, no invented numbers or quotes. College, trades, work, the military and business have equal standing. Do not claim tax-exempt status or deductible gifts until confirmed. Mark unfunded support as planned.

## Motion

`prefers-reduced-motion`, the footer's Pause motion button, `?motion=reduce`, no WebGL or a very short window all give the same story as a normal page. Every word in the room is real text in the HTML.

## Ship bar

`npm run build` runs types, copy rules, unit tests and the deploy contract. No sideways scroll from 360px. No axe violations. Form fields never reach analytics.
