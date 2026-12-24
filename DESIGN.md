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
| `--clay` | `#f14f34` | The closed room, and what is left of the ceiling in each year |
| `--dawn` | `#ffc7a1` | 10th grade |
| `--sun` | `#ffc02e` | 11th grade, what we ask, the Apply button in the header |
| `--day` | `#cdeaff` | 12th grade |
| `--sky` | `#9ad8ff` | Open ceiling, the paths, first year out, the final call |
| `--glow` | `#fff0d2` | Sunlight on a surface |
| `--clay-deep` | `#a81f2a` | Form errors |

Color tells the same story as the ceiling: the further a student goes, the more sky they see. Red means closed in, so never use it for an invitation.

Flat fields, edge to edge. Ink on every field is at least 4.5:1 (tested). One theme.

## Type

Anybody (display, 800) and Atkinson Hyperlegible Next (text), both self-hosted under the SIL Open Font License. Numerals come from Hanken Grotesk because Atkinson's zero is slashed. Anybody is for section titles and big moments; labels, questions and small headings use Atkinson bold. Sentence case, except the four stage names.

## People

Scale figures, seen from behind, looking at what's ahead. The mentor arrives with "Someone who stays" and is there from then on. Use real photographs once there are real students, with consent. Never stock or generated people.

The five paths are drawn, not photographed, and stay equal in size and order-neutral in copy.

## Clarity

A first-time visitor should be able to answer three questions quickly: what is this, what do I get, what do I do next. So the first screen says who it is for, that it is free and where; every ceiling panel explains its answer in one plain line; "The short version" and the four-step overview come before detail; and every role has one named action.

## Voice

Plain and direct. No pity, no saviors, no invented numbers or quotes. College, trades, work, the military and business have equal standing. Do not claim tax-exempt status or deductible gifts until confirmed. Mark unfunded support as planned.

## Motion

`prefers-reduced-motion`, the footer's Pause motion button, `?motion=reduce`, no WebGL or a very short window all give the same story as a normal page. Every word in the room is real text in the HTML.

## Ship bar

`npm run build` runs types, copy rules, unit tests and the deploy contract. No sideways scroll from 360px. No axe violations. Form fields never reach analytics.

## Landing page (while the site is gated)

`src/launch/` is the start of the Higher Ceiling brand. It does not load the full site's styles.

- **Idea:** the door is how a student gets in, the ceiling is how far they believe they can go. You stand in a dark room with a low ceiling, looking at a closed door with light around it. Scrolling walks you closer. Your name lights up on the door as you sign. Then the door opens and the ceiling rises.
- **Color:** Night `#1f1b17` is the room. Light `#ffca75` marks the way in: buttons, turning-point lines, the mark. Glow `#fff3d6` is for signatures. Plaster `#efe9e0` is for paper and print. Don't use Light as decoration.
- **Type:** League Gothic capitals, very large, for headlines and the wordmark: tall letters for a higher ceiling. Hanken Grotesk for reading. Mrs Saint Delafield is connected cursive, only for a signature. It is written on letter by letter, by a point of light.
- **Movement:** headlines and text are painted on the room's wall, so they pass you as you walk. “Raise the ceiling” grows taller. Without room, or with motion paused, the page scrolls normally.
- **Founder:** no headshot. Nothing of theirs is on the door until their letter. Then their signature writes itself in light, their brass plate is set under it. At the form both are gone: the door carries the visitor’s name and a Higher Ceiling plate.
- **Nameplate:** “What do you do?” engraves a brass plate under the signature as the person types.
- **Phones:** a headline is gone before it reaches the name and button above it.
- **Form:** each question sits inside its own box. The last one, what they could help a student see, learn, or do, matters most and leads the signup email.
- **Emails:** the same dark room, brass and light, built from tables so they hold up in any mail app. They read well with pictures and fonts off. The guide’s email uses only their first name.
- **Buttons:** the big door made small, on the same right-hand hinge. It stands ajar with light behind it, swings on hover or press, and “Sign the door” opens a little more with each answer.
- **Mark:** a line of light beside the name.
- **Pictures:** rendered in Blender by `scripts/door/scene.py`, no cartoons. The camera path is in `src/launch/shots.json`; the browser uses the same numbers to pin the name to the door. After changing it, render again, run `scripts/door/pack.py`, and use a new version folder.
- **Copy:** `src/launch/content.ts` is approved wording. Never show made-up signup counts or names.
- **After signing:** a poster made on the guide's device (`src/launch/poster.ts`): their signature, and their work in huge letters. It says “My name’s on the door,” never that they are already a guide. Then optional questions that update the same signup.
