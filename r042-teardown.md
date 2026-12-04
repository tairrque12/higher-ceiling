# Why Zero — technical teardown

Source: `https://why.zero.university/` fetched 2026-12-04. HTML comment says published 2026-10-27, commit `745ea67`. The page is one document: `index.html` (7.8KB), `assets/main-BYq3OzcY.js` (1.22MB), `assets/main-yeWZtezw.css` (20KB). No framework runtime. Not Next, Nuxt, Astro, or React. It is a Vite-built ES module, plain JavaScript, HTML, and CSS. A credit string in the bundle reads “Website designed by Zero University and developed by BUNQ LABS.”

## Libraries and versions

| Piece | In the bundle | Not in the bundle |
|---|---|---|
| Renderer | three.js **r160** (`three.js r160`, `revision: "160"`). `WebGLRenderer`, `EffectComposer`, `GLTFLoader`, `DRACOLoader`, `KTX2Loader`, `OrbitControls` (debug). Custom passes named in code: frosting, shatter, glass shards, lens blur, foreground noise. | React Three Fiber, OGL, regl |
| Scroll | A **custom scroll manager**. Wheel `deltaY` is clamped (±500) and added to `targetScrollPos`. `document.body` is `overflow: hidden`. Window scroll does not move. | Lenis, Locomotive Scroll, GSAP ScrollSmoother |
| Animation | **GSAP** with **ScrollTrigger** linked (`_u.ScrollTrigger.create`). The chapter story itself is not a ScrollTrigger pin. Each stage exposes `enter()` and `scrub(progress)`. | SplitText, Rive, Lottie |
| Audio | **Howler** (`Howler` / `Howl`). Stage ambiences and one-shot effects under `assets/audio/`. | Tone.js |
| Type in WebGL | Fonts named in draw calls: Newsreader, PP Supply Mono / Supply Sans, Google Sans Flex, Google Sans Code, Inter, Caveat, and a face called Bethany Elingston. Most story type is drawn into the canvas, not HTML. | |

Google Analytics (`G-N4VGV4H4EN`) and Google Fonts load from the HTML. The CSS HUD type is small; the only large DOM size is the loader at `6.25rem`.

## How the scroll story is driven

Stages are a list of objects `{ id, scrollVh, autoScroll, enter, scrub }`. Total length is the sum of `scrollVh`. Progress is `scroll / total`, then mapped into the active stage. A ruler UI labels the major beats `-100 BZ` through `0 BZ`.

| Order | id | scrollVh | What the code does |
|---|---|---|---|
| 1 | `gate0to1` | 50 | Auto-plays in 3.5s. Frosting pass spreads. Background shader `uProgress`. This is a transition, not a chapter. |
| 2 | `stage1` | 175 | Calls `scrollManager.setHeld(true)` so the user cannot skip ahead. Loads stage 2 and the world map. Holds, then releases. |
| 3 | `gate1to2` | 50 | Auto-plays. Stops stage-1 ambience. Glass-shatter model and pass. |
| 4 | `stage2` | 250 | `advanceAtEnd` at 99%. Loads stage 3. White page theme. Camera rig on. |
| 5 | `stage3` | 325 | Longest reading beat. Lens blur, money/hand texture, defer teardown of the previous stage. |
| 6 | `gate3to4` | 50 | Auto-plays in 3s. Tunnel model and light. |
| 7 | `stage4` | 368 | Longest stage. |
| 8 | `gate4to5` | 50 | Short auto transition. |
| 9 | `stage5` | 50 | Closing beat. |

Roughly 1,400 viewport-heights for five chapters. Transitions are their own scenes (frost, shatter, tunnel), about half a screen and self-advancing. Chapters hold for two to four screens. `scrub` writes uniforms and moves the camera group. `setHeld` pauses input. `autoScroll` plays a gate without the wheel. Assets for the next stage start loading when the current one is entered (`loadStageAssets`), two at a time.

The page opens behind a loader (a GSAP timeline on a counter/hand) and then pins a prompt, `DRAW A ZERO`. Until that gesture completes, the story does not start. There is a custom cursor atlas, an audio toggle, an XP counter, a “continue” button, and hold-to-advance. `touch-action` is none. Sound is part of the scene (Howler), including shatter, tunnel, and ambience beds.

## What is worth taking, and what is not

Worth the same class of technique:

- One fixed viewport. The world moves; the page does not stack cards.
- Scroll position is a single 0–1 story clock. Every fraction changes the camera or a uniform.
- Chapters get more than one screen. Transitions get a beat of their own.
- Type is enormous and lives in the same frame as the picture, including across the cut.
- The close is a different scale of type, not another card.

Not taken, because the brief forbids them or they are someone else's:

- The draw-a-zero gate and the loader that blocks the story.
- `overflow: hidden` and a fake scroll position. Keyboard, anchors, and the real scroll offset have to keep working.
- Sound.
- Their models, textures, copy, green field, and HUD (XP, BZ ruler, custom cursor).

## Recording

A headless pass of the live site is `r042-why-zero-reference.mp4`. The loader and the draw-a-zero gate sit in front of the story, and wheel input does not advance past them. The stage list above is from the bundle, not from clicking through a finished run.
