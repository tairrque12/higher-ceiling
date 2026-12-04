/**
 * Faces that never paint the first screen: italic Source Serif (footer motto) and Geist Mono
 * (small labels). Their @font-face rules would otherwise sit in the render-blocking stylesheet.
 * They load after `load` and an idle gap. Monospace fallbacks advance 0.6em like Geist Mono and
 * every label has a fixed line-height, so the later swap does not move layout.
 */
export function loadDeferredFonts(): void {
  const load = () => {
    void import("@fontsource-variable/source-serif-4/opsz-italic.css");
    void import("@fontsource-variable/geist-mono/wght.css");
  };
  const idle = () =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(load, { timeout: 3000 }) : window.setTimeout(load, 200);
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}
