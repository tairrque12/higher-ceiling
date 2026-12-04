# Higher Ceiling — Design System

R04, The Story. These tokens are the only colors in the interface.

## Legal line

Form 202 and Form 1023-EZ are open. Public copy says **Founding cohort · Austin, Texas**. Do not claim 501(c)(3) or tax-deductible status, a deduction, or a filed determination. Do not mention JAG or an Army ethics review.

## Color

| Name | Hex | Role |
|---|---|---|
| Midnight | `#11151D` | Text on Ivory. Background in dark mode. |
| Ivory | `#F3F1E9` | Background in light mode. Text on Midnight. |
| Horizon Ink | `#344EAA` | The only light-mode accent. |
| Horizon Blue | `#AABCF7` | The only dark-mode accent. |

Light mode is Ivory with Midnight text. Dark mode inverts that pair. The accent is for the founding-list button, the active window, and focus. It is not a second text color for body copy, and pathways are not color-coded.

Measured pairs: Ivory on Midnight 16.16:1. Ivory on Horizon Ink 6.59:1. Midnight on Horizon Blue 9.79:1.

## Type

Source Serif 4 for headlines, the wordmark, and the email field. Geist for interface text and buttons. Geist Mono for the small place line.

## Motion

With motion on, the page is one fixed viewport. Lenis smooths the wheel, and the document scroll position stays real so anchors and the keyboard still work. GSAP ScrollTrigger reads that position as a single story clock. A WebGL camera (three.js) carries the four drawings through the hook, the problem, each path, and the close. `prefers-reduced-motion`, and the `hc-reduce` class, leave the static chapters in place with every path note open. There is no entry gate, no loader in front of the story, and no sound.
