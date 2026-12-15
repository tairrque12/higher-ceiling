// Lazy WebGL chunk. Loaded only after `load` + idle, so the HTML hero and the poster are the first
// paint. Plain three.js with named imports: React Three Fiber's reconciler alone (~54 KB gzip) would
// push this chunk past the 170 KB budget.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearSRGBColorSpace,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  RedFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  type Matrix4,
  type Intersection,
  type Object3D,
} from "three";
import { igniteLevels } from "@/brain/ignite";
import {reliefVert, reliefFrag} from "./relief";
import { makeEtching } from "./etching";
import { discoveryFrame } from "../story/framing";
import { getGeo } from "../story/geometry";
import { releaseProgress } from "../story/convergence";
import { nextFrameHold } from "./hold";
import { clamp, discoveryVisual } from "@/brain/discovery";
import { sceneFor } from "@/brain/scene";
import { selectedPathway } from "@/brain/selection";
import { BRAIN_MESH_URL, loadRQB, type BrainMesh } from "@/brain/brain/rqb";
import { BRAINSTEM_CUT, meshSurface, occluderPositions, regionAnchors, REGION, type Samples } from "@/brain/brain/surface";
import { DPR_CAP, MOBILE_MAX } from "@/brain/tier";
import type { ScenePayload } from "@/brain/words";
import { clusterCenter, clusterRadius, layoutPage, pageMetrics, pivot, seeded, shellPoint } from "@/brain/story/layout";
import { buildAtlas, type Atlas } from "./atlas";
import { buildMasks, placeMark, type MarkBox, type Mask, type MarkRect } from "./mark";
import { createPerf } from "./perf";
import { pointFrag, pointVert, wordFrag, wordVert } from "./shaders";
import { setLiveStage, type WarmRidge } from "./live-stage";
import { scanWarmRidge } from "./ridge";

export { getStage, type WarmRidge } from "./live-stage";

export type StageOptions = {
  canvas: HTMLCanvasElement;
  tier: "A" | "B";
  cursor: HTMLElement;
  cursorLabel: HTMLElement;
  tip: HTMLElement;
  labels: { enter: string; names: readonly string[] };
  capture: boolean;
  /** Poster capture: greeked words, fixed pose ("d" desktop, "m" stacked). */
  poster: "d" | "m" | null;
  onStatus: (text: string) => void;
  onLive: () => void;
  onEnter: (region: number) => void;
  embedded?: {
    /** A still scene that retains region emphasis for reduced-motion visitors. */
    staticMotion?: boolean;
    hasRegion: (region: number) => boolean;
    emphasizedRegion: () => number;
    onHoverRegion?: (region: number) => void;
  };
};

export type FrameContext = {
  camera: PerspectiveCamera;
  world: Matrix4;
  width: number;
  height: number;
  story: Story;
  projectedRegion?: (region: number, side?: -1 | 1, height?: number) => { x: number; y: number; boundary?: boolean } | undefined;
};

export type StageHandle = {
  dispose: () => void;
  wake: () => void;
  story: Story;
  books: { title: string; highlights: number }[];
  /** Region anchor points in brain space: books, podcasts, YouTube, ideas. */
  anchors: [number, number, number][];
  stacked: () => boolean;
  /** Called every frame after uniforms are set, before render. Returns an unsubscribe. */
  onFrame: (fn: (ctx: FrameContext) => void) => () => void;
  /** Called after the stage resizes. Returns an unsubscribe. */
  onResize: (fn: () => void) => () => void;
  /**
   * Four invitation-handoff sources, in CSS pixels relative to the viewport.
   * Returns null when the stage is not live (tier C, not yet onLive, disposed).
   * Does no GPU work and does not start the rAF loop.
   */
  warmRidge(): WarmRidge[] | null;
  /** Once true, a scroll timeline owns the story pose and resize no longer resets it. */
  control: { value: boolean };
};

/** Set by the landing mountStage before boot() resumes. Embedded mounts leave it alone. */
let landingPublish: StageHandle | null = null;

const TIERS = {
  A: { points: 85000, size: 0.036, px: 11 },
  B: { points: 9000, size: 0.048, px: 13 },
} as const;

/** Tilt is capped at ±6° and settles within 800 ms of pointer-leave. */
const TILT_MAX = (6 * Math.PI) / 180;
const TILT_K = 5.5;
const REGION_FADE_S = 0.25;

/** Phones and portrait tablets stack the brain above the copy. Mirrors the CSS media query. */
export const isStacked = (w: number, h: number) => w <= MOBILE_MAX || w / h < 1.05;

/** Story state, scrubbed by the scroll timeline and the dive; the hero values are the rest pose. */
export type Story = {
  rotY: number; rotX: number; offX: number; offY: number; scale: number;
  book: number; page: number; spin: number; camZ: number; fov: number;
  dive: number; core: number; scatter: number; mark: number;
  regionL: number; bookL: number; marginsGlow: number; camY: number; opacity: number;
};

/** Rest pose; the poster box in landing.css is derived from the same numbers. */
export function heroPose(width: number, height: number, poster: "d" | "m" | null = null): Partial<Story> {
  const aspect = width / Math.max(1, height);
  if (poster === "m") return { rotY: 0.42, rotX: 0.14, offX: 0, offY: 0.88, scale: 0.7 };
  if (isStacked(width, height)) {
    return { rotY: 0.42, rotX: 0.14, offX: 0, offY: 1.04, scale: 0.54 * Math.min(1.15, Math.max(0.85, aspect / 0.46)) };
  }
  return { rotY: 0.42, rotX: 0.14, offX: 0.6998 * aspect, offY: 0.02, scale: 1.22 * Math.min(1, aspect / 1.6) };
}

type Palette = { dark: boolean; ink: Color; lit: Color; muted: Color; warm: Color; bg: Color; primary: Color };

/** The shaders write to the canvas unconverted, so palette hexes are passed through as raw sRGB. */
const hex = (value: string) => new Color().setStyle(value, LinearSRGBColorSpace);

function readPalette(): Palette {
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  const css = getComputedStyle(root);
  const pick = (name: string, fallback: string) => hex(css.getPropertyValue(name).trim() || fallback);
  return {
    dark,
    ink: pick("--ld-ink", dark ? "#A8BAE0" : "#2E4A78"),
    lit: pick("--ld-lit", dark ? "#F3E9D6" : "#16243F"),
    muted: pick("--ld-muted", dark ? "#B8AC9A" : "#6E6457"),
    warm: pick("--ld-warm", dark ? "#D9A866" : "#8F5F24"),
    bg: pick("--background", dark ? "#1B1917" : "#F7F4EE"),
    primary: pick("--primary", dark ? "#A8BAE0" : "#33507F"),
  };
}

type SceneModel = {
  surface: BrainMesh;
  words: InstancedBufferGeometry;
  core: InstancedBufferGeometry;
  points: BufferGeometry;
  occluder: BufferGeometry;
  occRegions: Uint8Array;
  wordMat: ShaderMaterial;
  pointMat: ShaderMaterial;
  wordCount: number;
  masks: { wide: Mask; stacked: Mask };
  aspects: Float32Array;
  wordMark: BufferAttribute;
  pointMark: BufferAttribute;
  wordLine: BufferAttribute;
  pointLine: BufferAttribute;
};

function buildModel(
  words: Samples,
  points: Samples,
  occ: BrainMesh,
  payload: ScenePayload,
  atlas: Atlas,
  tier: "A" | "B",
  stacked: boolean,
  masks: { wide: Mask; stacked: Mask },
): SceneModel {
  const kept: { word: string; book: number }[] = [];
  let at = 0;
  payload.bookRuns.forEach((run, book) => {
    for (let k = 0; k < run; k++) {
      const word = payload.words[at++];
      if (atlas.cells.has(word)) kept.push({ word, book });
    }
  });
  const stream = kept.slice(0, words.count);
  const n = stream.length;
  const bookRand = seeded(7);
  const centers = payload.books.map((_, i) => clusterCenter(i, stacked));
  const radii = payload.books.map((b) => clusterRadius(b.highlights, stacked));
  const quad = new PlaneGeometry(1, 1);
  const wordGeo = new InstancedBufferGeometry();
  wordGeo.index = quad.index;
  wordGeo.setAttribute("position", quad.getAttribute("position"));
  wordGeo.setAttribute("uv", quad.getAttribute("uv"));
  const aBrain = new InstancedBufferAttribute(words.positions.subarray(0, n * 3), 3);
  const aUV = new Float32Array(n * 4);
  const aAspect = new Float32Array(n);
  const aBookPos = new Float32Array(n * 3);
  const aCenter = new Float32Array(n * 3);
  stream.forEach(({ word, book }, i) => {
    const c = atlas.cells.get(word)!;
    const r = radii[book] * (0.82 + 0.18 * Math.cbrt(bookRand()));
    aBookPos.set(shellPoint(bookRand, centers[book], r), i * 3);
    aCenter.set(centers[book], i * 3);
    aUV[i * 4] = c[0];
    aUV[i * 4 + 1] = c[1];
    aUV[i * 4 + 2] = c[2];
    aUV[i * 4 + 3] = c[3];
    aAspect[i] = c[4] * 0.82;
  });
  wordGeo.setAttribute("aBrain", aBrain);
  wordGeo.setAttribute("aBook", new InstancedBufferAttribute(aBookPos, 3));
  wordGeo.setAttribute("aPage", new InstancedBufferAttribute(layoutPage(aAspect, stacked), 3));
  wordGeo.setAttribute("aCenter", new InstancedBufferAttribute(aCenter, 3));
  wordGeo.setAttribute("aNormal", new InstancedBufferAttribute(words.normals.subarray(0, n * 3), 3));
  wordGeo.setAttribute("aUV", new InstancedBufferAttribute(aUV, 4));
  wordGeo.setAttribute("aAspect", new InstancedBufferAttribute(aAspect, 1));
  wordGeo.setAttribute("aRand", new InstancedBufferAttribute(words.rand.subarray(0, n), 1));
  wordGeo.setAttribute("aAO", new InstancedBufferAttribute(words.ao.subarray(0, n), 1));
  wordGeo.setAttribute("aKind", new InstancedBufferAttribute(new Float32Array(n), 1));
  const wordMark = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const wordLine = new InstancedBufferAttribute(new Float32Array(n), 1);
  wordGeo.setAttribute("aMark", wordMark);
  wordGeo.setAttribute("aLine", wordLine);
  wordGeo.instanceCount = n;

  const coreCount = tier === "A" ? 700 : 260;
  const coreRand = seeded(99);
  const cBrain = new Float32Array(coreCount * 3);
  const cNormal = new Float32Array(coreCount * 3);
  const cUV = new Float32Array(coreCount * 4);
  const cAspect = new Float32Array(coreCount);
  const cRand = new Float32Array(coreCount);
  for (let j = 0; j < coreCount; j++) {
    const word = stream[Math.floor(coreRand() * n)].word;
    const c = atlas.cells.get(word)!;
    const a = coreRand() * Math.PI * 2;
    const rad = 0.22 + Math.pow(coreRand(), 0.7) * 1.1;
    cBrain.set([Math.cos(a) * rad * 1.25, Math.sin(a) * rad, 1.2 - coreRand() * 9.5], j * 3);
    cNormal.set([0, 0, 1], j * 3);
    cUV.set(c.slice(0, 4), j * 4);
    cAspect[j] = c[4] * 0.82;
    cRand[j] = bookRand();
  }
  const coreGeo = new InstancedBufferGeometry();
  coreGeo.index = quad.index;
  coreGeo.setAttribute("position", quad.getAttribute("position"));
  coreGeo.setAttribute("uv", quad.getAttribute("uv"));
  const cPos = new InstancedBufferAttribute(cBrain, 3);
  for (const name of ["aBrain", "aBook", "aPage", "aCenter"]) coreGeo.setAttribute(name, cPos);
  coreGeo.setAttribute("aNormal", new InstancedBufferAttribute(cNormal, 3));
  coreGeo.setAttribute("aUV", new InstancedBufferAttribute(cUV, 4));
  coreGeo.setAttribute("aAspect", new InstancedBufferAttribute(cAspect, 1));
  coreGeo.setAttribute("aRand", new InstancedBufferAttribute(cRand, 1));
  coreGeo.setAttribute("aAO", new InstancedBufferAttribute(new Float32Array(coreCount), 1));
  coreGeo.setAttribute("aKind", new InstancedBufferAttribute(new Float32Array(coreCount).fill(1), 1));
  coreGeo.setAttribute("aMark", new InstancedBufferAttribute(new Float32Array(coreCount * 3), 3));
  coreGeo.setAttribute("aLine", new InstancedBufferAttribute(new Float32Array(coreCount), 1));
  coreGeo.instanceCount = coreCount;

  const np = points.count;
  const pointGeo = new BufferGeometry();
  const pos = new BufferAttribute(points.positions.subarray(0, np * 3), 3);
  pointGeo.setAttribute("position", pos);
  pointGeo.setAttribute("aBrain", pos);
  const weights = payload.books.map((b) => b.highlights);
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
  const pBook = new Float32Array(np * 3);
  for (let i = 0; i < np; i++) {
    let x = bookRand() * weightSum;
    let book = 0;
    while (book < weights.length - 1 && x > weights[book]) x -= weights[book++];
    const r = (radii[book] ?? 0.3) * (1.05 + bookRand() * 0.25);
    pBook.set(shellPoint(bookRand, centers[book] ?? [0, 0, 0], r), i * 3);
  }
  pointGeo.setAttribute("aBook", new BufferAttribute(pBook, 3));
  const pointMark = new BufferAttribute(new Float32Array(np * 3), 3);
  const pointLine = new BufferAttribute(new Float32Array(np), 1);
  pointGeo.setAttribute("aMark", pointMark);
  pointGeo.setAttribute("aLine", pointLine);
  pointGeo.setAttribute("aNormal", new BufferAttribute(points.normals.subarray(0, np * 3), 3));
  pointGeo.setAttribute("aRegion", new BufferAttribute(points.regions.subarray(0, np), 1));
  pointGeo.setAttribute("aRand", new BufferAttribute(points.rand.subarray(0, np), 1));
  pointGeo.setAttribute("aAO", new BufferAttribute(points.ao.subarray(0, np), 1));

  const occluder = new BufferGeometry();
  occluder.setAttribute("position", new BufferAttribute(occluderPositions(occ), 3));
  occluder.setAttribute("normal",new BufferAttribute(occ.nor,3));
  occluder.setAttribute("aSulc",new BufferAttribute(occ.sulc,1));
  occluder.setIndex(new BufferAttribute(occ.idx, 1));
  occluder.computeBoundingSphere();

  const texture = new DataTexture(atlas.data, atlas.width, atlas.height, RedFormat, UnsignedByteType);
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;

  const pal = readPalette();
  const shared = {
    uPivot: { value: new Vector3(...pivot(stacked)) },
    uDarkV: { value: pal.dark ? 1 : 0 },
    uTime: { value: 0 },
    uBook: { value: 0 },
    uPage: { value: 0 },
    uPointer: { value: new Vector3(9, 9, 9) },
    uPointerAmt: { value: 0 },
    uDrift: { value: 1 },
    uSpin: { value: 0 },
    uMark: { value: 0 },
    uMarkOffset: { value: 0 },
    uRelease: { value: 0 },
    uMarkH: { value: 0.1 },
    uMP: { value: new Vector3(9, 9, 0) },
    uMPAmt: { value: 0 },
    uPrimary: { value: pal.primary },
  };
  const colors = () => ({
    uInk: { value: pal.ink },
    uLit: { value: pal.lit },
    uBg: { value: pal.bg },
    uOpacity: { value: 1 },
    uDark: { value: pal.dark ? 1 : 0 },
  });
  const wordMat = new ShaderMaterial({
    vertexShader: wordVert,
    fragmentShader: wordFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      ...colors(),
      uDive: { value: 0 },
      uHover: { value: 0 },
      uSize: { value: TIERS[tier].size },
      uPageH: { value: pageMetrics(stacked).h },
      uCore: { value: 0 },
      uAtlas: { value: texture },
      uAtlasWord: { value: 0 },
      uWarm: { value: pal.warm },
      uHoverWarm: { value: 0 },
    },
  });
  const pointMat = new ShaderMaterial({
    vertexShader: pointVert,
    fragmentShader: pointFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      ...colors(),
      uPx: { value: 30 },
      uEmbedded: { value: 0 },
      uAtlasAttention: { value: new Float32Array(5) },
      uHoverRegion: { value: -1 },
      uHoverAmt: { value: 0 },
      uIgnite: { value: new Vector4(0, 0, 0, 0) },
      uDiscovery: { value: 0 },
      uMarginsGlow: { value: 0 },
      uScatter: { value: 0 },
      uMuted: { value: pal.muted },
      uWarm: { value: pal.warm },
    },
  });
  return { surface: occ, words: wordGeo, core: coreGeo, points: pointGeo, occluder, occRegions: occ.reg, wordMat, pointMat, wordCount: n, masks, aspects: aAspect, wordMark, pointMark, wordLine, pointLine };
}

function applyPalette(model: SceneModel) {
  const p = readPalette();
  for (const m of [model.wordMat, model.pointMat]) {
    m.uniforms.uDarkV.value = p.dark ? 1 : 0;
    m.uniforms.uDark.value = p.dark ? 1 : 0;
    m.uniforms.uInk.value = p.ink;
    m.uniforms.uLit.value = p.lit;
    m.uniforms.uBg.value = p.bg;
    m.uniforms.uPrimary.value = p.primary;
  }
  model.pointMat.uniforms.uMuted.value = p.muted;
  model.pointMat.uniforms.uWarm.value = p.warm;
  model.wordMat.uniforms.uWarm.value = p.warm;
}

type Pointer = { has: boolean; x: number; y: number; ndc: Vector2; touch: boolean };

type Size = { width: number; height: number };

function startScene(renderer: WebGLRenderer, model: SceneModel, opts: StageOptions, pointer: Pointer, initial: Size) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, initial.width / Math.max(1, initial.height), 0.01, 50);
  camera.position.set(0, 0, 6.2);
  const raycaster = new Raycaster();
  const group = new Group();
  const relief=opts.embedded || opts.poster ? null : new ShaderMaterial({
    vertexShader:reliefVert, fragmentShader:reliefFrag, transparent:true, depthWrite:true,
    uniforms:{
      uInk:model.pointMat.uniforms.uInk, uDark:model.pointMat.uniforms.uDark,
      uStory:{value:new Vector4()}, uShow:{value:0}, uCut:{value:BRAINSTEM_CUT * 0.965},
    },
  });
  const occ = new Mesh(model.occluder, relief ?? new MeshBasicMaterial({colorWrite:false}));
  occ.renderOrder = 0;
  model.pointMat.uniforms.uEmbedded.value = opts.embedded ? 1 : 0;
  const points = new Points(model.points, model.pointMat);
  points.renderOrder = 1;
  points.frustumCulled = false;
  const words = new Mesh(model.words, model.wordMat);
  words.renderOrder = 2;
  words.frustumCulled = false;
  group.add(occ, points, words);
  const etching=opts.embedded || opts.poster ? null : makeEtching(model.surface, opts.tier==="B");
  const frameManuscript=etching ? discoveryFrame() : null;
  if(etching) group.add(etching.field);
  const coreWords = new Mesh(model.core, model.wordMat);
  coreWords.renderOrder = 3;
  coreWords.frustumCulled = false;
  scene.add(group, coreWords);

  const size: Size = { width: 0, height: 0 };
  const live = { time: 0, drift: 0, yawGain: 1, paused: false, amt: 0, tiltX: 0, tiltY: 0, hover: -1, lastRegion: -1, hoverSmooth: 0, over: false, tint: 0, tapped: -2, lens: false };
  const target = new Vector3(9, 9, 9);
  const lensAt = new Vector3(9, 9, 0);
  const cur = new Vector3(9, 9, 9);
  const hits: Intersection<Object3D>[] = [];
  const story: Story = { rotY: 0, rotX: 0, offX: 0, offY: 0, scale: 1, book: 0, page: 0, spin: 0, camZ: 6.2, fov: 35, camY: 0, dive: 0, core: 0, scatter: 0, mark: 0, regionL: 0, bookL: 0, marginsGlow: 0, opacity: 1 };
  const perf = { frames: 0, elapsed: 0, slow: 0, dpr: renderer.getPixelRatio() };

  // On a struggling GPU, thin the background stipple while the page moves.
  // The active engraving keeps every fibre. Always restore the full print at rest.
  const scrollQuality = { input: -Infinity, previous: 0, slowFrames: 0, thin: false };
  const backgroundCount = model.points.getAttribute("position").count;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  const control = { value: false };
  const frameHooks = new Set<(ctx: FrameContext) => void>();
  const resizeHooks = new Set<() => void>();
  const markBox: { rect: MarkRect; amt: number; timer: ReturnType<typeof setTimeout> | 0 } = { rect: { x: 0, y: 0, w: 0, h: 0 }, amt: 0, timer: 0 };
  const lockupBox = (): MarkBox | null => {
    const slot = document.querySelector(".ld-mark-fallback");
    const pin = slot?.closest(".ld-foot-pin");
    if (!slot || !pin) return null;
    const slotRect = slot.getBoundingClientRect();
    const pinRect = pin.getBoundingClientRect();
    if (slotRect.width < 8 || slotRect.height < 8) return null;
    // The canvas is fixed to the viewport. Particles land where the lockup sits
    // once the footer pin is stuck at the top, which is its offset inside the pin.
    return {
      x: slotRect.left - pinRect.left,
      y: slotRect.top - pinRect.top,
      w: slotRect.width,
      h: slotRect.height,
    };
  };
  const placeWordmark = () => {
    const stacked = isStacked(size.width, size.height);
    const placed = placeMark(
      stacked ? model.masks.stacked : model.masks.wide,
      size,
      lockupBox(),
      model.aspects,
      model.wordMark.array as Float32Array,
      model.wordLine.array as Float32Array,
      model.pointMark.array as Float32Array,
      model.pointLine.array as Float32Array,
      6.2,
      35,
    );
    model.wordMark.needsUpdate = true;
    model.pointMark.needsUpdate = true;
    model.wordLine.needsUpdate = true;
    model.pointLine.needsUpdate = true;
    model.wordMat.uniforms.uMarkH.value = placed.wordH * (size.width < 768 ? 1.15 : 1);
    markBox.rect = placed.rect;
  };
  // The Library atlas is wider than the original portrait-like field. Fit the
  // same rotating scene to that field, retaining the compact-screen framing.
  const embeddedScale = ({ width, height }: Size) => {
    const aspect = width / Math.max(1, height);
    const wide = Math.max(0, Math.min(1, (width - 450) / 260));
    const headroom = Math.max(0, Math.min(1, (height - 335) / 155));
    return Math.min(1.26 + (0.30 + 0.11 * headroom) * wide, aspect * (1.12 - 0.12 * wide));
  };
  const resize = (next: Size) => {
    const first = size.width === 0;
    size.width = next.width;
    size.height = next.height;
    if (first) placeWordmark();
    else {
      clearTimeout(markBox.timer);
      markBox.timer = setTimeout(placeWordmark, 150);
    }
    renderer.setSize(next.width, next.height);
    camera.aspect = next.width / Math.max(1, next.height);
    camera.updateProjectionMatrix();
    if (!control.value) {
      Object.assign(story, opts.embedded
        ? { rotY: 0.42, rotX: 0.14, offX: 0, offY: 0, scale: embeddedScale(next) }
        : heroPose(next.width, next.height, opts.poster));
    }
    resizeHooks.forEach((fn) => fn());
  };
  resize(initial);
  const lockup = document.querySelector(".ld-mark-fallback");
  const lockupObserver = typeof ResizeObserver === "undefined" || !lockup ? null : new ResizeObserver(() => placeWordmark());
  if (lockup && lockupObserver) lockupObserver.observe(lockup);
  document.fonts?.ready.then(placeWordmark).catch(() => undefined);
  const ctx: FrameContext = { camera, world: occ.matrixWorld, width: size.width, height: size.height, story };
  if (opts.embedded?.onHoverRegion) {
    // Reuse existing surface samples, never add particles or change the region map.
    // Only the cached endpoint is projected every frame. Visibility is checked at
    // most ~8 Hz; no DOM measurement or new particle sampling occurs in the frame hook.
    const positions = model.points.getAttribute("aBrain");
    const normals = model.points.getAttribute("aNormal");
    const regions = model.points.getAttribute("aRegion");
    const grouped: number[][] = Array.from({ length: 5 }, () => []);
    for (let i = 0; i < positions.count; i++) grouped[regions.getX(i)]?.push(i);
    const samples = grouped.flatMap((indices, region) => Array.from({ length: Math.min(32, indices.length) }, (_, j) => {
      const i = indices[Math.floor(j * indices.length / Math.min(32, indices.length))];
      return { region, local: new Vector3().fromBufferAttribute(positions, i), normal: new Vector3().fromBufferAttribute(normals, i), score: 0 };
    }));
    const projected = new Vector3(), normal = new Vector3(), toward = new Vector3();
    const ray = new Raycaster();
    const intersections: Intersection<Object3D>[] = [];
    let chosen: (typeof samples)[number] | undefined;
    let lastRegion = -1, lastSide = 0, checked = -Infinity;
    const point = { x: 0, y: 0, boundary: false };
    const edge = new Vector2();
    ctx.projectedRegion = (region, side = -1, height = 0.5) => {
      const now = performance.now();
      if (region !== lastRegion || side !== lastSide || now - checked > 120) {
        checked = now; lastRegion = region; lastSide = side;
        const visible = samples.filter((sample) => {
          projected.copy(sample.local).applyMatrix4(occ.matrixWorld);
          normal.copy(sample.normal).transformDirection(occ.matrixWorld);
          toward.copy(camera.position).sub(projected).normalize();
          if (normal.dot(toward) < 0.12) return false;
          projected.project(camera);
          // Stay on the label-facing half; a hidden/far-side region gets a
          // truthful silhouette fallback instead of a line across the brain.
          if (projected.x * side < -0.08 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) return false;
          sample.score = projected.x * side - Math.abs((1 - projected.y) / 2 - height) * 0.6;
          return true;
        }).sort((a, b) => b.score - a.score);
        const regional = visible.filter((sample) => sample.region === region);
        const best = regional[0] ?? visible[0];
        const stable = chosen && visible.includes(chosen) && best && chosen.region === best.region && best.score - chosen.score < 0.12 ? [chosen] : [];
        const candidates = [...new Set([...stable, ...regional.slice(0, 3), ...visible.slice(0, 3)])];
        chosen = undefined;
        for (const candidate of candidates) {
          projected.copy(candidate.local).applyMatrix4(occ.matrixWorld);
          const distance = projected.distanceTo(camera.position);
          toward.copy(projected).sub(camera.position).normalize();
          ray.set(camera.position, toward);
          intersections.length = 0;
          occ.raycast(ray, intersections);
          if (intersections.some((hit) => hit.distance < distance - 0.08)) continue;
          chosen = candidate;
          break;
        }
        if (!chosen) {
          // A ray just inside the projected outer contour resolves to the
          // visible occluder surface, even when the thematic region is behind it.
          const contour = samples.map((sample) => {
            projected.copy(sample.local).applyMatrix4(occ.matrixWorld).project(camera);
            return { sample, x: projected.x, y: projected.y,
              score: projected.x * side - Math.abs((1 - projected.y) / 2 - height) * 0.6 };
          }).sort((a, b) => b.score - a.score);
          for (const candidate of contour.slice(0, 4)) {
            edge.set(candidate.x - side * 0.025, candidate.y);
            ray.setFromCamera(edge, camera);
            intersections.length = 0;
            occ.raycast(ray, intersections);
            const hit = intersections.sort((a, b) => a.distance - b.distance)[0];
            if (!hit) continue;
            chosen = { ...candidate.sample, region: -1, local: occ.worldToLocal(hit.point.clone()) };
            break;
          }
        }
      }
      if (!chosen) return;
      projected.copy(chosen.local).applyMatrix4(occ.matrixWorld).project(camera);
      point.x = (projected.x + 1) * size.width / 2;
      point.y = (1 - projected.y) * size.height / 2;
      point.boundary = chosen.region !== region;
      return point;
    };
  }

  /** Region under the pointer: -2 off the brain, -1 on structure, else a content region. */
  const hitRegion = (): number => {
    if (story.mark > 0.05) return -2;
    raycaster.setFromCamera(pointer.ndc, camera);
    hits.length = 0;
    occ.raycast(raycaster, hits);
    let hit: Intersection<Object3D> | undefined;
    for (const h of hits) if (!hit || h.distance < hit.distance) hit = h;
    if (!hit?.face) return -2;
    target.copy(hit.point);
    occ.worldToLocal(target);
    const region = model.occRegions[hit.face.a] ?? REGION.BOOKS;
    return (opts.embedded ? opts.embedded.hasRegion(region) : region !== REGION.STRUCT) ? region : -1;
  };

  const YAW_AMP = 0.14;
  const YAW_W = (Math.PI * 2) / 24;
  const perfMon = createPerf(opts.tier, backgroundCount);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const timerExt = perfMon.flag ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null;
  let gpuQuery: WebGLQuery | null = null;
  const renderScene = () => {
    if (!timerExt) {
      renderer.render(scene, camera);
      return;
    }
    if (gpuQuery) {
      const available = gl.getQueryParameter(gpuQuery, gl.QUERY_RESULT_AVAILABLE);
      const disjoint = gl.getParameter(timerExt.GPU_DISJOINT_EXT);
      if (available && !disjoint) perfMon.setGpu((gl.getQueryParameter(gpuQuery, gl.QUERY_RESULT) as number) / 1e6);
      if (available || disjoint) {
        gl.deleteQuery(gpuQuery);
        gpuQuery = null;
      }
    }
    if (!gpuQuery) {
      gpuQuery = gl.createQuery();
      if (gpuQuery) gl.beginQuery(timerExt.TIME_ELAPSED_EXT, gpuQuery);
      renderer.render(scene, camera);
      if (gpuQuery) gl.endQuery(timerExt.TIME_ELAPSED_EXT);
    } else renderer.render(scene, camera);
  };
  let heldEmpty = false;
  let skipped = false;
  const frame = (rawDt: number) => {
    const cpu0 = perfMon.flag ? performance.now() : 0;
    const L = live;
    const dt = opts.capture ? 0 : Math.min(0.05, rawDt);
    if (!L.paused) {
      L.time += dt;
      L.drift += dt * YAW_W;
    }
    const S = story;
    const height = Math.max(1, window.innerHeight);
    const release = opts.embedded || opts.capture ? 0 : releaseProgress(getGeo().invitationTop - window.scrollY, height);
    model.wordMat.uniforms.uRelease.value = release;
    const artScale=frameManuscript?.(camera,size.width,size.height) ?? 0;
    const now = performance.now();
    const moving = artScale > 0 && !opts.capture && !L.paused && now - scrollQuality.input < 220;
    if (moving) {
      const interval = now - scrollQuality.previous;
      scrollQuality.slowFrames = interval > 38 && interval < 300 ? scrollQuality.slowFrames + 1 : 0;
      if (scrollQuality.slowFrames >= 2) scrollQuality.thin = true;
    } else {
      scrollQuality.slowFrames = 0;
      scrollQuality.thin = false;
    }
    scrollQuality.previous = now;
    const fraction = scrollQuality.thin ? 0.45 : 1;
    model.points.setDrawRange(0, Math.ceil(backgroundCount * fraction));
    model.words.instanceCount = Math.ceil(model.wordCount * fraction);
    if (artScale > 0) group.position.set(0, 0, 0);
    else group.position.set(S.offX * (1 - S.dive), S.offY * (1 - S.dive), 0);
    group.scale.setScalar(artScale || S.scale);
    const discoveryNow = discoveryVisual();
    if (!L.paused) {
      const chapter = Math.max(discoveryNow.levels[0], discoveryNow.levels[1], discoveryNow.levels[2], discoveryNow.growth);
      const chapterAmt = chapter <= 0 ? 0 : chapter >= 0.45 ? 1 : chapter / 0.45;
      const yawTarget = 1 - clamp(Math.max(L.amt, chapterAmt, S.mark, S.book));
      L.yawGain += (yawTarget - L.yawGain) * (1 - Math.exp(-dt * 2.5));
    }
    group.rotation.set(S.rotX + L.tiltX, S.rotY + Math.sin(L.drift) * YAW_AMP * L.yawGain + L.tiltY, 0);
    occ.visible = S.book < 0.05 && S.mark < 0.02;
    coreWords.visible = S.core > 0.001;
    group.updateMatrixWorld();

    if (camera.position.y !== S.camY || camera.position.z !== S.camZ || camera.fov !== S.fov) {
      camera.position.set(0, S.camY, S.camZ);
      camera.fov = S.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    let region = -1;
    let over = false;
    if (pointer.has && S.book < 0.15 && S.dive === 0) {
      const hit = hitRegion();
      over = hit !== -2;
      region = Math.max(-1, hit);
    }
    const k = 1 - Math.exp(-dt * 8);
    const R = markBox.rect;
    // On phones the footer is in document flow. Move the projected glyph
    // targets with it without rebuilding the particle buffers during scroll.
    const markOffset = !opts.embedded && size.width < 768 && S.mark > 0
      ? (getGeo().footerTop - window.scrollY) : 0;
    model.wordMat.uniforms.uMarkOffset.value = 2 * markOffset / Math.max(1, size.height);
    // Pointer projection follows the canvas as it enters the footer.
    const pointerY = (1 - pointer.ndc.y) * size.height / 2;
    const lens =
      pointer.has && !pointer.touch && !L.paused && S.mark > 0.6 && S.dive === 0 &&
      pointer.x >= R.x - 20 && pointer.x <= R.x + R.w + 20 &&
      pointerY >= R.y + markOffset - 20 && pointerY <= R.y + markOffset + R.h + 20;
    if (lens) {
      raycaster.setFromCamera(pointer.ndc, camera);
      const { origin, direction } = raycaster.ray;
      const t = -origin.z / (direction.z || -1e-6);
      lensAt.set(origin.x + direction.x * t, origin.y + direction.y * t + markOffset * 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, size.height), 0);
    }
    markBox.amt += ((lens ? (L.paused ? 0.6 : 1) : 0) - markBox.amt) * (opts.capture ? 1 : k);
    if (over) cur.lerp(target, opts.capture ? 1 : 1 - Math.exp(-dt * 14));
    L.amt += ((over ? 1 : 0) - L.amt) * (opts.capture ? 1 : k);
    const tilting = pointer.has && !pointer.touch && !opts.embedded?.staticMotion;
    const tx = tilting ? -Math.max(-1, Math.min(1, pointer.ndc.y)) * TILT_MAX * (1 - S.book) : 0;
    const ty = tilting ? Math.max(-1, Math.min(1, pointer.ndc.x)) * TILT_MAX * (1 - S.book) : 0;
    const kt = opts.capture ? 1 : 1 - Math.exp(-dt * TILT_K);
    L.tiltX += (tx - L.tiltX) * kt;
    L.tiltY += (ty - L.tiltY) * kt;

    if (over !== L.over || lens !== L.lens || (opts.embedded && region !== L.hover)) {
      L.over = over;
      L.lens = lens;
      const ring = (opts.embedded ? region >= 0 : over || lens) && !pointer.touch;
      (opts.embedded ? opts.canvas : document.body).classList.toggle("rq-over-brain", ring);
      opts.cursor.classList.toggle("is-on", ring);
      opts.cursor.classList.toggle("is-mark", lens);
    }
    if (region !== L.hover) {
      L.hover = region;
      if (!L.paused) L.tint = 0;
      opts.cursorLabel.textContent = opts.labels.names[region] ?? opts.labels.enter;
      if (opts.embedded?.onHoverRegion) {
        opts.embedded.onHoverRegion(region);
      } else {
        if (region >= 0) opts.tip.dataset.region = String(region);
        opts.tip.hidden = region < 0;
      }
    }
    if (over || lens) {
      opts.cursor.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
    }
    if ((over || lens) && !opts.embedded?.onHoverRegion) {
      const tw = opts.tip.offsetWidth;
      const th = opts.tip.offsetHeight;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x = pointer.x + 50 + tw > vw - 8 ? pointer.x - tw - 46 : pointer.x + 50;
      x = Math.max(8, Math.min(vw - tw - 8, x));
      const y = Math.max(8, Math.min(vh - th - 8, pointer.y - 20));
      opts.tip.style.transform = `translate3d(${x}px,${y}px,0)`;
    }

    const W = model.wordMat.uniforms;
    const P = model.pointMat.uniforms;
    // Pause and reduced motion show the settled type. The pour only runs while motion is on.
    W.uMark.value = L.paused ? 0 : S.mark;
    if (lens) W.uMP.value.copy(lensAt);
    W.uMPAmt.value = markBox.amt;
    W.uTime.value = L.time;
    W.uDrift.value = L.paused ? 0 : 1;
    W.uPointer.value.copy(cur);
    W.uPointerAmt.value = opts.embedded?.staticMotion ? 0 : L.amt * (1 - S.dive);
    W.uHover.value = region >= 0 && region <= REGION.IDEAS && !opts.embedded?.staticMotion ? 1 : 0;
    W.uBook.value = S.book;
    W.uPage.value = S.page;
    W.uSpin.value = S.spin * 0.35;
    W.uCore.value = S.core;
    W.uDive.value = S.dive;
    const emphasized = opts.embedded?.emphasizedRegion() ?? selectedPathway();
    if (region >= 0) L.lastRegion = region;
    else if (emphasized >= 0) L.lastRegion = emphasized;
    const hovering = region >= 0 || emphasized >= 0;
    if (L.paused || opts.capture) {
      L.tint = 1;
      L.hoverSmooth = hovering ? 1 : 0;
    } else {
      L.tint = Math.min(1, L.tint + dt / REGION_FADE_S);
      const aim = hovering ? 1 : 0;
      L.hoverSmooth += (aim - L.hoverSmooth) * (1 - Math.exp(-dt * (hovering ? 8 : 5)));
    }
    if (L.hoverSmooth < 0.01) L.lastRegion = -1;
    P.uHoverRegion.value = L.lastRegion;
    P.uHoverAmt.value = L.hoverSmooth * (region >= 0 ? L.tint : 1);
    W.uHoverWarm.value = opts.embedded ? 0 : L.hoverSmooth;
    if (opts.embedded) {
      // Label, keyboard and canvas previews share one attention target. The
      // previous region eases out while the next responds on this frame.
      const attention = P.uAtlasAttention.value as Float32Array;
      const active = emphasized >= 0 ? emphasized : region;
      const blend = opts.embedded.staticMotion ? 1 : 1 - Math.exp(-Math.min(0.25, rawDt) * 12);
      for (let i = 0; i < attention.length; i++) attention[i] += ((i === active ? 1 : 0) - attention[i]) * blend;
      W.uAtlasWord.value = attention[REGION.BOOKS];
    }
    P.uMarginsGlow.value = S.marginsGlow;
    const spike = igniteLevels();
    (P.uIgnite.value as Vector4).set(spike[0], spike[1], spike[2], spike[3]);
    const discovery=discoveryVisual();
    P.uDiscovery.value=opts.embedded?0:discovery.growth;
    if(relief) relief.uniforms.uShow.value=artScale>0 ? (.20 + .30*discovery.levels[0]) * (1 - release) : 0;
    if(etching){
      etching.reveal(discovery.levels[2] > 0 ? 2 : discovery.levels[1] > 0 ? 1 : 0);
      const u=etching.uniforms;
      etching.field.visible=discovery.levels[0]>0 && artScale>0;
      u.uChapter.value.set(discovery.levels[0],discovery.levels[1],discovery.levels[2],discovery.growth);
      relief?.uniforms.uStory.value.copy(u.uChapter.value);
      u.uClock.value=L.time;
      u.uPixel.value=renderer.getPixelRatio()*Math.min(17,8.4*artScale+2.5);
      u.uBlue.value.copy(P.uInk.value);u.uLit.value.copy(P.uLit.value);u.uWarm.value.copy(P.uWarm.value);
    }
    const veil = S.opacity;
    P.uOpacity.value = veil * (1 - discovery.levels[0] * (opts.embedded ? 0 : .30));
    W.uOpacity.value = veil * (1 - S.marginsGlow * 0.45) * (opts.embedded ? 1 : .68 - discovery.levels[0] * .54 - discovery.growth * .075);
    P.uScatter.value = S.scatter;
    P.uPx.value = TIERS[opts.tier].px * renderer.getPixelRatio() * (size.height / 900);

    ctx.width = size.width;
    ctx.height = size.height;
    frameHooks.forEach((fn) => fn(ctx));
    // Once the invitation has released every particle off-screen and the
    // colophon has not started to pour, the frame is empty. Draw that empty
    // frame once, then hold it; scroll wakes the loop again.
    const hold = nextFrameHold(heldEmpty, {
      embedded: Boolean(opts.embedded),
      capture: Boolean(opts.capture),
      release,
      mark: S.mark,
    });
    if (hold.draw) renderScene();
    heldEmpty = hold.heldEmpty;
    skipped = hold.stop;
    if (perfMon.flag) perfMon.pushCpu(performance.now(), performance.now() - cpu0);

    if (!opts.capture) {
      perf.frames += 1;
      perf.elapsed += rawDt;
      if (perf.frames >= 24) {
        const fps = perf.frames / perf.elapsed;
        const before = perf.dpr;
        perf.slow = fps < (opts.tier === "A" ? 50 : 40) ? perf.slow + 1 : 0;
        if (perf.slow >= 1 && perf.dpr > 1) {
          perf.dpr = Math.max(1, perf.dpr - 0.25);
          renderer.setPixelRatio(perf.dpr);
          renderer.setSize(size.width, size.height);
          perf.slow = 0;
          perfMon.noteStep({ t: performance.now(), from: before, to: perf.dpr, fps });
          if (perfMon.flag === 2) {
            const pix = new Uint8Array(4);
            gl.readPixels((gl.drawingBufferWidth / 2) | 0, (gl.drawingBufferHeight / 2) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
            if (pix[3] === 0) perfMon.noteBlank();
          }
        }
        perf.frames = 0;
        perf.elapsed = 0;
      }
      perfMon.setView(renderer.getPixelRatio(), renderer.domElement.width, renderer.domElement.height);
    }
  };

  let raf = 0;
  let last = 0;
  let framesDrawn = 0;
  const loop = (now: number) => {
    const started = performance.now();
    const dt = last ? (now - last) / 1000 : 0;
    if (perfMon.flag && last) perfMon.pushRaf(now, now - last);
    last = now;
    frame(dt);
    framesDrawn += 1;
    perfMon.paint(now);
    if (skipped) {
      raf = 0;
      return;
    }
    // Let the driver queue draws without a synchronous GPU readback.
    const slow = performance.now() - started > 16;
    // Tier B holds a still after a couple of frames, unless the hover ramp is
    // still open. Otherwise a phone tap paints before the warm mix is visible.
    // Pause, a hidden tab, and a slow frame stop the loop. Scroll wakes it.
    if (live.paused || document.hidden || (opts.tier === "B" && framesDrawn >= 2 && !(live.hoverSmooth > 0.01 && live.hoverSmooth < 0.99)) || slow) {
      if (slow) perfMon.noteStop();
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  let booted = false;
  const setRunning = (on: boolean) => {
    if (!booted) return;
    if (on && !raf) {
      last = 0;
      raf = requestAnimationFrame(loop);
    } else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const root = document.documentElement;
  let visible = true;
  const sync = () => {
    live.paused = root.classList.contains("rq-paused") || Boolean(opts.embedded?.staticMotion);
    applyPalette(model);
    framesDrawn = 0;
    if (booted) setRunning(true);
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
  const io = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting) && !document.hidden;
    setRunning(visible);
  });
  io.observe(opts.canvas);
  const wake = () => {
    framesDrawn = 0;
    setRunning(!document.hidden);
  };
  const onScroll = () => {
    if (etching && !opts.capture) {
      scrollQuality.input = performance.now();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(wake, 240);
    }
    wake();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", wake);
  document.addEventListener("hc-ignite", wake);
  document.addEventListener("hc-discovery", wake);
  const onClick = (e: PointerEvent | MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as Element | null)?.closest("a,button,input,select,textarea,label,.ld-copy,.ld-sec,.ld-foot,.ld-head,.ld-form")) return;
    const isTouch = "pointerType" in e && e.pointerType !== "mouse" && e.pointerType !== "";
    if (isTouch) {
      // The landing tooltip previews before a second tap. Library hotspots select on the first tap.
      const rect = opts.canvas.getBoundingClientRect();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      const region = hitRegion();
      if (region === -2 || (opts.embedded && region < 0)) {
        pointer.has = false;
        live.tapped = -2;
        return;
      }
      if (opts.embedded?.onHoverRegion) {
        e.preventDefault();
        opts.onEnter(region);
        return;
      }
      if (live.tapped === region) {
        e.preventDefault();
        opts.onEnter(region);
        return;
      }
      live.tapped = region;
      pointer.has = true;
      pointer.touch = true;
      wake();
      return;
    }
    if (!live.over || (opts.embedded && live.hover < 0)) return;
    e.preventDefault();
    opts.onEnter(live.hover);
  };
  const hitTarget = opts.embedded ? opts.canvas : document;
  hitTarget.addEventListener("click", onClick as EventListener);

  let disposed = false;
  let liveRaf = 0;
  const ridgeLocals = scanWarmRidge(model.points.getAttribute("aBrain")).map((point) => new Vector3(point.x, point.y, point.z));
  const projected = new Vector3();
  // Last rendered matrices only. No wake(), no world-matrix refresh: a paused loop stays on the frozen pose.
  const warmRidge = (): WarmRidge[] | null => {
    if (!booted || disposed || ridgeLocals.length !== 4) return null;
    const rect = opts.canvas.getBoundingClientRect();
    return ridgeLocals.map((local) => {
      projected.copy(local).applyMatrix4(group.matrixWorld).project(camera);
      return {
        x: ((projected.x + 1) * rect.width) / 2 + rect.left,
        y: ((-projected.y + 1) * rect.height) / 2 + rect.top,
      };
    });
  };
  const boot = async () => {
    const compile = (renderer as WebGLRenderer & { compileAsync?: (scene: Scene, camera: PerspectiveCamera) => Promise<void> }).compileAsync;
    if (compile) {
      try {
        await compile.call(renderer, scene, camera);
      } catch {
        /* a driver without parallel compile falls back to the first draw */
      }
    }
    // Yield so mountStage can publish the landing handle before onLive.
    await Promise.resolve();
    if (disposed) return;
    frame(0);
    booted = true;
    if (!opts.embedded && landingPublish) setLiveStage(landingPublish);
    opts.onLive();
    setRunning(visible && !document.hidden);
  };
  void boot();

  return {
    resize,
    story,
    control,
    wake,
    onFrame: (fn: (c: FrameContext) => void) => {
      frameHooks.add(fn);
      return () => void frameHooks.delete(fn);
    },
    onResize: (fn: () => void) => {
      resizeHooks.add(fn);
      return () => void resizeHooks.delete(fn);
    },
    warmRidge,
    dispose() {
      disposed = true;
      frameHooks.clear();
      resizeHooks.clear();
      booted = true;
      setRunning(false);
      perfMon.dispose();
      if (gpuQuery) gl.deleteQuery(gpuQuery);
      cancelAnimationFrame(liveRaf);
      mo.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", wake);
      document.removeEventListener("hc-ignite", wake);
      document.removeEventListener("hc-discovery", wake);
      clearTimeout(markBox.timer);
      lockupObserver?.disconnect();
      hitTarget.removeEventListener("click", onClick as EventListener);
      (opts.embedded ? opts.canvas : document.body).classList.remove("rq-over-brain");
      clearTimeout(settleTimer);
      etching?.dispose();
      occ.material.dispose();
    },
  };
}

let sliceAt = performance.now();
const nextSlice = async () => {
  if (performance.now() - sliceAt < 8) return;
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  sliceAt = performance.now();
};

function serifFamily(): string {
  const css = getComputedStyle(document.documentElement);
  const named = css.getPropertyValue("--font-source-serif").trim().replace(/^["']|["']$/g, "");
  const first = named || css.getPropertyValue("--font-serif").split(",")[0]?.trim().replace(/^["']|["']$/g, "");
  return `"${first || "Georgia"}"`;
}

function concatSamples(parts: Samples[]): Samples {
  const count = parts.reduce((sum, part) => sum + part.count, 0);
  const out: Samples = {
    count,
    positions: new Float32Array(count * 3),
    normals: new Float32Array(count * 3),
    regions: new Float32Array(count),
    ao: new Float32Array(count),
    rand: new Float32Array(count),
  };
  let at = 0;
  for (const part of parts) {
    out.positions.set(part.positions.subarray(0, part.count * 3), at * 3);
    out.normals.set(part.normals.subarray(0, part.count * 3), at * 3);
    out.regions.set(part.regions.subarray(0, part.count), at);
    out.ao.set(part.ao.subarray(0, part.count), at);
    out.rand.set(part.rand.subarray(0, part.count), at);
    at += part.count;
  }
  return out;
}

export async function mountStage(opts: StageOptions): Promise<StageHandle> {
  const fontFamily = serifFamily();
  const [surfaceMesh, occMesh] = await Promise.all([
    loadRQB(BRAIN_MESH_URL[opts.tier]),
    loadRQB(BRAIN_MESH_URL.occluder),
  ]);
  const source = sceneFor(opts.tier);
  const surface = meshSurface(surfaceMesh);
  const pathwayRegions = [REGION.BOOKS, REGION.PODCASTS, REGION.YOUTUBE, REGION.IDEAS] as const;
  const parts: Samples[] = [];
  const words: string[] = [];
  const bookRuns: number[] = [];
  let cursor = 0;
  for (let i = 0; i < pathwayRegions.length; i++) {
    const run = source.bookRuns[i] ?? 0;
    let sampled = await surface.sample({ count: run, seed: 11 + i * 17, bias: "crown", only: pathwayRegions[i] }, nextSlice);
    if (sampled.count < Math.min(run, 30)) {
      sampled = await surface.sample({ count: run, seed: 29 + i * 13, bias: "none", only: pathwayRegions[i] }, nextSlice);
    }
    const n = Math.min(sampled.count, run);
    const slice = source.words.slice(cursor, cursor + n);
    sampled.count = slice.length;
    parts.push(sampled);
    words.push(...slice);
    bookRuns.push(slice.length);
    cursor += run;
  }
  const payload: ScenePayload = {
    v: 1,
    words,
    bookRuns,
    books: source.books.map((book, i) => ({ title: book.title, highlights: bookRuns[i] ?? 0 })),
  };
  if (payload.words.length === 0) throw new Error("no words to render");
  const wordSamples = concatSamples(parts);
  const points = await surface.sample({ count: TIERS[opts.tier].points, seed: 5, bias: "sulci" }, nextSlice);
  const atlas = await buildAtlas(payload.words, fontFamily, opts.poster !== null);
  await nextSlice();
  const masks = await buildMasks(fontFamily);
  await nextSlice();
  const stacked = isStacked(window.innerWidth, window.innerHeight);
  const model = buildModel(wordSamples, points, occMesh, payload, atlas, opts.tier, stacked, masks);
  opts.onStatus("");
  await nextSlice();

  const pointer: Pointer = { has: false, x: 0, y: 0, ndc: new Vector2(9, 9), touch: false };
  let poke = () => {};
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (!opts.embedded && (e.target as Element | null)?.closest("a,button,input,select,textarea,label,.ld-copy,.ld-sec,.ld-form,.ld-head")) {
      pointer.has = false;
      poke();
      return;
    }
    pointer.touch = false;
    const rect = opts.canvas.getBoundingClientRect();
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    pointer.has = true;
    poke();
  };
  const onLeave = () => {
    pointer.has = false;
    poke();
  };
  const moveTarget = opts.embedded ? opts.canvas : window;
  const leaveTarget = opts.embedded ? opts.canvas : document.documentElement;
  const renderer = new WebGLRenderer({
    canvas: opts.canvas,
    // Point sprites and alpha-tested word quads are already soft-edged; 4x MSAA
    // roughly doubled GPU time per frame in measurement with no visible gain.
    antialias: false,
    alpha: true,
    powerPreference: opts.tier === "A" ? "high-performance" : "low-power",
    preserveDrawingBuffer: opts.capture,
  });
  moveTarget.addEventListener("pointermove", onMove as EventListener, { passive: true });
  leaveTarget.addEventListener("pointerleave", onLeave);
  renderer.setClearColor(0x000000, 0);
  const cap = opts.tier === "B" ? 1 : DPR_CAP[opts.tier];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));

  const measure = (): Size => {
    const rect = opts.canvas.parentElement!.getBoundingClientRect();
    return { width: Math.round(rect.width), height: Math.round(rect.height) };
  };
  let last = measure();
  const anchors = regionAnchors(occMesh);
  await nextSlice();
  renderer.initTexture(model.wordMat.uniforms.uAtlas.value as DataTexture);
  const stage = startScene(renderer, model, opts, pointer, last);
  poke = stage.wake;
  const ro = new ResizeObserver(() => {
    const next = measure();
    if (next.width === last.width && Math.abs(next.height - last.height) < 2) return;
    last = next;
    stage.resize(next);
  });
  ro.observe(opts.canvas.parentElement!);

  const handle: StageHandle = {
    wake: stage.wake,
    story: stage.story,
    control: stage.control,
    onFrame: stage.onFrame,
    onResize: stage.onResize,
    books: payload.books,
    anchors,
    stacked: () => isStacked(window.innerWidth, window.innerHeight),
    warmRidge: () => stage.warmRidge(),
    dispose() {
      if (landingPublish === handle) {
        landingPublish = null;
        setLiveStage(null);
      }
      ro.disconnect();
      moveTarget.removeEventListener("pointermove", onMove as EventListener);
      leaveTarget.removeEventListener("pointerleave", onLeave);
      stage.dispose();
      renderer.dispose();
      model.words.dispose();
      model.core.dispose();
      model.points.dispose();
      model.occluder.dispose();
      model.wordMat.dispose();
      model.pointMat.dispose();
    },
  };
  if (!opts.embedded) landingPublish = handle;
  return handle;
}

