import { FRAGMENT, VERTEX } from "./room-shader.ts";
import { site } from "./content.ts";
import { fitSize, fitStack } from "./type.ts";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Scroll script, in viewport heights from the top of the pinned scene. */
export const FIRST_PANEL = 1.75;
export const PANEL = 0.6;
const ROOF = FIRST_PANEL + 5 * PANEL + 0.1;
const EXIT = ROOF + 1.55;
export const SCENE_LENGTH = EXIT + 0.75;

/** Depth of the two figures as a share of the room, and the ceiling panels, far to near. */
const EDGES = [0.97, 0.846, 0.75, 0.674, 0.611, 0.56];

type Uniforms = Record<string, WebGLUniformLocation | null>;

/** Two columns of five lines: the answers the sun writes, then the quotes on the panels. */
function drawType(size: number, reach: readonly number[], bandAspect: readonly number[], panelAspect: readonly number[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const row = size / 10;
  const widths: [string, number][] = [["ultra-condensed", 50], ["condensed", 75], ["normal", 100], ["expanded", 125], ["extra-expanded", 150]];
  const draw = (text: string, index: number, aspect: number, fillX: number, fillY: number, left = false) => {
    // `aspect` is the band's real width over height, so the squeeze below undoes the atlas squeeze.
    const target = (aspect * fillX) / fillY;
    let best = widths[0]!;
    let gap = Infinity;
    let box = { w: 1, up: 1, down: 0 };
    for (const option of widths) {
      ctx.font = `800 ${option[0]} 100px "Anybody Variable"`;
      const m = ctx.measureText(text);
      const up = m.actualBoundingBoxAscent;
      const down = m.actualBoundingBoxDescent;
      const off = Math.abs(Math.log(m.width / (up + down) / target));
      if (off < gap) { gap = off; best = option; box = { w: m.width, up, down }; }
    }
    ctx.font = `800 ${best[0]} 100px "Anybody Variable"`;
    const natural = box.w / (box.up + box.down);
    // Never stretch letters more than a little; leave air instead.
    const stretch = clamp(target / natural, 0.88, 1.14);
    const wide = Math.min(1, (natural * stretch) / target);
    const tall = Math.min(1, target / (natural * stretch));
    const w = size * fillX * wide;
    const h = row * fillY * tall;
    ctx.save();
    ctx.translate(left ? size * 0.022 : (size - w) / 2, index * row + (row - h) / 2);
    ctx.scale(w / box.w, h / (box.up + box.down));
    ctx.fillText(text, 0, box.up);
    ctx.restore();
  };
  site.ceiling.panels.forEach((panel, i) => {
    draw(panel.answer, i, bandAspect[i]!, reach[i]!, 0.7, true);
    draw(panel.quote, i + 5, panelAspect[i]!, 0.96, 0.62);
  });
  return canvas;
}

export function startRoom(section: HTMLElement): () => void {
  const pin = section.querySelector<HTMLElement>(".scene-pin")!;
  const canvas = section.querySelector<HTMLCanvasElement>("canvas")!;
  const find = (s: string) => section.querySelector<HTMLElement>(s)!;
  const hero = find(".hero");
  const heroHead = find(".hero h1");
  const heroFoot = find(".hero-foot");
  const definition = find(".definition");
  const payoff = find(".payoff");
  const payoffHead = find(".payoff-head");
  const beats = [...section.querySelectorAll<HTMLElement>(".beats li")];
  const skip = find(".scene-skip");
  const student = find(".fig-student");
  const mentor = find(".fig-mentor");

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return () => {};
  let u: Uniforms = {};
  let texture: WebGLTexture | null = null;
  let typeKey = "";
  let fontsReady = false;

  function build(): boolean {
    const g = gl!;
    const program = g.createProgram();
    for (const [kind, source] of [[g.VERTEX_SHADER, VERTEX], [g.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = g.createShader(kind)!;
      g.shaderSource(shader, source);
      g.compileShader(shader);
      g.attachShader(program, shader);
    }
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) {
      if (import.meta.env.DEV) console.error(g.getAttachedShaders(program)?.map((s) => g.getShaderInfoLog(s)).join("\n"));
      return false;
    }
    g.useProgram(program);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.bindAttribLocation(program, 0, "a");
    g.vertexAttribPointer(g.getAttribLocation(program, "a"), 2, g.FLOAT, false, 0, 0);
    u = {};
    for (const name of ["uRes", "uDpr", "uWall", "uVp", "uD", "uPanel", "uRoof", "uFlat", "uSun", "uFig", "uType", "uType0"]) u[name] = g.getUniformLocation(program, name);
    texture = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, texture);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
    typeKey = "";
    return true;
  }
  if (!build()) return () => {};

  let vw = 0, vh = 0, dpr = 1, top = 0;
  let headWide = false;
  let shown = -1;
  let target = 0;
  let intro = window.scrollY > 40 ? 1 : 0;
  let introStart = 0;
  let lean = 0, leanTo = 0;
  let frame = 0;
  let scale = 1;
  let slow = 0;
  let last = 0;

  function measure() {
    vw = pin.clientWidth;
    vh = pin.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 2 : 1.5) * scale;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    top = section.getBoundingClientRect().top + window.scrollY;
    headWide = vw / vh > 1.05;
    section.dataset.wide = headWide ? "1" : "";
    shown = -1;
    readScroll();
  }
  function readScroll() {
    target = clamp((window.scrollY - top) / vh, 0, SCENE_LENGTH);
    request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  /** Lay a stack of fitted lines on the wall and let it take whatever height is left. */
  function stand(el: HTMLElement, lines: readonly string[], width: number, room: number, floor: number) {
    const leading = headWide ? 1.02 : 1;
    const wdth = fitStack(lines, width, room, leading);
    const spans = el.querySelectorAll<HTMLElement>(headWide ? ".wide > span" : ".narrow > span");
    let y = floor;
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const size = fitSize(lines[i]!, wdth, width);
      const span = spans[i];
      if (!span) continue;
      span.style.fontSize = `${size.toFixed(2)}px`;
      span.style.fontStretch = `${wdth.toFixed(2)}%`;
      span.style.transform = `translateY(${(y - size).toFixed(1)}px)`;
      y -= size * leading;
    }
  }
  const show = (el: HTMLElement, amount: number) => {
    el.style.opacity = amount.toFixed(3);
    el.style.visibility = amount < 0.01 ? "hidden" : "visible";
  };

  function draw(p: number, now: number) {
    const g = gl!;
    const wide = headWide;
    const lit = ease(p, FIRST_PANEL - 0.5, FIRST_PANEL);
    const roof = ease(p, ROOF, ROOF + 0.75);
    const exit = ease(p, EXIT, SCENE_LENGTH - 0.04);

    // The room, in wall pixels. The ceiling starts pressed down on the headline and lifts.
    const width = Math.min(vw * (wide ? 0.86 : 0.9), 1560);
    const xl = (vw - width) / 2;
    const raise = 1 - (1 - intro) ** 3;
    const opened = clamp((p - FIRST_PANEL) / (5 * PANEL));
    const heroTop = mix(wide ? 0.43 : 0.36, wide ? 0.27 : 0.18, raise) - lean * 0.02;
    const yt = vh * mix(mix(heroTop, wide ? 0.29 : 0.24, lit), wide ? 0.25 : 0.2, opened) + vh * (wide ? 0.09 : 0.02) * roof;
    const footHeight = heroFoot.offsetHeight + (wide ? 34 : 26);
    const heroFloor = Math.min(vh * 0.68, vh - footHeight);
    const yb = mix(heroFloor, vh * (wide ? 0.79 : 0.72), lit);
    const vy = mix(yb - vh * 0.13, yb - vh * 0.12, lit);
    const slide = exit * vh * 1.12;
    const D = Math.max(vw, vh * 0.8) * 1.1;
    const wallH = yb - yt;

    const slope = (D * (0.985 - EDGES[5]!)) / (wallH * 0.93);
    const panels = new Float32Array(20);
    for (let i = 0; i < 5; i += 1) {
      const from = FIRST_PANEL + i * PANEL;
      // The first panel starts ajar, so there is light on the student from the first frame.
      const open = mix(i === 0 ? (wide ? 0.15 : 0.22) * raise : 0, 1, ease(p, from, from + 0.42));
      panels.set([D * (EDGES[i + 1]! + 0.004), D * (EDGES[i]! - 0.004), open, ease(open, 0.2, 0.5)], i * 4);
    }

    // Figures stand on the floor with their feet at one depth.
    // On a phone the student starts up close beside the headline, then steps back to make room for the words.
    const depth = wide ? 0.8 : mix(0.9, 0.78, lit);
    const person = vh * (wide ? 0.36 : mix(0.25, 0.128, lit));
    const stay = ease(p, FIRST_PANEL + 4 * PANEL, FIRST_PANEL + 4 * PANEL + 0.45);
    const enter = wide ? Math.max(raise, lit) : raise;
    const sx = xl + width * (wide ? 0.885 : mix(0.86, 0.74, lit)) + (1 - enter) * vw * 0.3;
    const mx = xl + width * (wide ? 0.805 : 0.645) + (1 - stay) * vw * 0.5;
    const place = (el: HTMLElement, x: number, h: number, on: boolean) => {
      const s = 1 / depth;
      el.style.height = `${(h * s).toFixed(1)}px`;
      el.style.transform = `translate(${(vw / 2 + (x - vw / 2) * s).toFixed(1)}px,${(vy + (yb - vy) * s + slide - h * s).toFixed(1)}px) translateX(-50%)`;
      el.style.visibility = on ? "visible" : "hidden";
    };
    place(student, sx, person, enter > 0.01);
    place(mentor, mx, person * 1.07, stay > 0.01);

    if (fontsReady) {
      const key = `${Math.round(vw / 40)}:${Math.round(vh / 40)}`;
      if (key !== typeKey && p > 0.05 || !typeKey) {
        typeKey = key;
        const finalH = vh * (wide ? 0.52 : 0.5);
        const bands = [0, 1, 2, 3, 4].map((i) => (width * 0.93) / ((EDGES[i]! - EDGES[i + 1]! - 0.008) * D / ((D * (0.985 - EDGES[5]!)) / (finalH * 0.93))));
        const tiles = [0, 1, 2, 3, 4].map((i) => {
          const rise = vh * (wide ? 0.38 : 0.36);
          const h = rise / EDGES[i + 1]! - rise / EDGES[i]!;
          return ((width * 0.93 * 0.56) / ((EDGES[i]! + EDGES[i + 1]!) / 2)) / h;
        });
        g.bindTexture(g.TEXTURE_2D, texture);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, drawType(vw * dpr > 900 ? 2048 : 1024, wide ? [0.73, 0.73, 0.73, 0.73, 0.73] : [0.94, 0.94, 0.94, 0.6, 0.53], bands, tiles));
        g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      }
    }

    g.viewport(0, 0, canvas.width, canvas.height);
    g.uniform2f(u.uRes!, vw, vh);
    g.uniform1f(u.uDpr!, canvas.height / vh);
    g.uniform4f(u.uWall!, xl, yt + slide, xl + width, yb + slide);
    g.uniform2f(u.uVp!, vw / 2 + 0.01, vy + slide);
    g.uniform1f(u.uD!, D);
    g.uniform4fv(u.uPanel!, panels);
    g.uniform1f(u.uRoof!, roof);
    g.uniform1f(u.uFlat!, exit);
    g.uniform2f(u.uSun!, wide ? -0.1 : -0.05, slope);
    g.uniform4fv(u.uFig!, new Float32Array([sx, 0, enter > 0.01 ? person : 0, yb + slide, mx, 0, stay > 0.01 ? person * 1.07 : 0, yb + slide]));
    g.uniform1f(u.uType0!, depth);
    g.drawArrays(g.TRIANGLES, 0, 3);

    // Words that are real text sit over the room.
    const out = 1 - ease(p, 0.25, 0.7);
    show(hero, out);
    if (out > 0.01) {
      const pad = wide ? 26 : 14;
      const head = width * (wide ? 0.82 : 0.76) - pad * (wide ? 1.5 : 1);
      heroHead.style.left = `${xl + pad}px`;
      stand(heroHead, wide ? site.hero.wide : site.hero.narrow, head, wallH - (wide ? 34 : 22), yb - (wide ? 8 : 4));
      heroFoot.style.left = heroFoot.style.right = `${Math.max(20, xl + (wide ? pad : 2))}px`;
      heroFoot.style.top = `${yb + (wide ? 26 : 18)}px`;
    }
    const define = ease(p, 0.7, 0.95) * (1 - ease(p, FIRST_PANEL - 0.35, FIRST_PANEL - 0.05));
    show(definition, define);
    if (define > 0.01) {
      definition.style.left = `${xl + (wide ? 40 : 18)}px`;
      definition.style.width = `${width * (wide ? 0.68 : 0.75) - (wide ? 40 : 18)}px`;
      definition.style.top = `${yt + wallH / 2}px`;
    }
    show(skip, ease(p, 0.7, 0.95) * (1 - ease(p, ROOF - 0.1, ROOF + 0.2)));
    beats.forEach((beat, i) => {
      const from = FIRST_PANEL + i * PANEL;
      const on = ease(p, from - 0.22, from - 0.02) * (1 - (i === 4 ? ease(p, ROOF - 0.1, ROOF + 0.2) : ease(p, from + PANEL - 0.24, from + PANEL - 0.1)));
      show(beat, on);
      beat.style.setProperty("--answer", ease(p, from + 0.12, from + 0.36).toFixed(3));
      beat.style.left = `${Math.max(20, xl)}px`;
    });
    const pay = ease(p, ROOF + 0.55, ROOF + 0.75);
    show(payoff, pay);
    if (pay > 0.01) {
      const pad = wide ? 40 : 16;
      const w = width * (wide ? 0.72 : 1) - pad * (wide ? 1 : 2);
      payoff.style.transform = `translateY(${slide.toFixed(1)}px)`;
      payoffHead.style.left = `${xl + pad}px`;
      const grow = ease(p, ROOF + 0.5, ROOF + 1.15);
      stand(payoffHead, wide ? site.ceiling.payoffWide : site.ceiling.payoffNarrow, w, (wallH - 40) * mix(0.35, wide ? 0.96 : 0.78, grow), wide ? yb - 16 : yb - vh * 0.115);
      const job = payoff.querySelector<HTMLElement>("p:last-child")!;
      job.style.left = `${Math.max(20, xl + (wide ? pad : 2))}px`;
      job.style.top = `${yb + (wide ? 28 : vh * 0.11)}px`;
    }

    if (last && now - last < 200) {
      // If a device can't keep up, soften the light before dropping frames.
      slow = now - last > 30 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 14 && scale > 0.5) { scale *= 0.75; slow = 0; measure(); }
    }
    last = now;
  }

  function tick(now: number) {
    frame = 0;
    if (!vw || !vh) return; // Not laid out yet; the resize observer will ask again.
    if (intro < 1) {
      if (!introStart) introStart = now;
      intro = clamp((now - introStart - 150) / 1700);
    }
    lean += (leanTo - lean) * 0.08;
    const next = shown < 0 ? target : Math.abs(target - shown) < 0.0008 ? target : shown + (target - shown) * 0.16;
    const settled = next === shown && intro === 1 && Math.abs(leanTo - lean) < 0.002;
    const visible = window.scrollY < top + section.offsetHeight;
    if (!settled && visible) { shown = next; draw(shown, now); section.classList.add("is-lit"); request(); }
    else last = 0;
  }

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || target > 0.6) return;
    leanTo = 1 - 2 * (event.clientY / vh);
    request();
  };
  const onLost = (event: Event) => { event.preventDefault(); };
  const onRestored = () => { if (build()) { shown = -1; request(); } };
  const resize = new ResizeObserver(measure);
  resize.observe(pin);
  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  void document.fonts.load('800 100px "Anybody Variable"').then(() => { fontsReady = true; shown = -1; request(); });

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    window.removeEventListener("scroll", readScroll);
    window.removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    section.classList.remove("is-lit");
    for (const el of section.querySelectorAll<HTMLElement>("[style]")) el.removeAttribute("style");
  };
}


