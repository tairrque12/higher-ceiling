// Lazy WebGL chunk. Imported after load + idle, never on the hero path.
// Adapted from the RIQMIND landing engine: same mesh, shaders, and mark morph,
// refilled with Higher Ceiling pathway words and a cobalt ink.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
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
  WebGLRenderer,
} from "three";
import { BRAIN_MESH_URL, loadRQB, type BrainMesh } from "../brain/rqb";
import { REGION, meshSurface, occluderPositions, type Samples } from "../brain/surface";
import { poseFromProgress, type Story } from "../pose";
import { DPR_CAP } from "../tier";
import { POINT_BUDGET, WORD_BUDGET, cortexWords } from "../words";
import { buildAtlas, type Atlas } from "./atlas";
import { buildMask, placeMark, type Mask } from "./mark";
import { pointFrag, pointVert, wordFrag, wordVert } from "./shaders";

export type StageOptions = {
  canvas: HTMLCanvasElement;
  tier: "A" | "B";
  capture: boolean;
  onLive: () => void;
};

export type StageHandle = {
  dispose: () => void;
  story: Story;
  control: { value: boolean };
};

const TIERS = {
  A: { points: POINT_BUDGET.A, words: WORD_BUDGET.A, size: 0.074, px: 13 },
  B: { points: POINT_BUDGET.B, words: WORD_BUDGET.B, size: 0.086, px: 12 },
} as const;

const TILT_MAX = (6 * Math.PI) / 180;
const hex = (value: string) => new Color().setStyle(value, LinearSRGBColorSpace);

type Palette = { dark: boolean; ink: Color; lit: Color; bg: Color };

function readPalette(): Palette {
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim() || (dark ? "#1B1917" : "#F7F4EE");
  return {
    dark,
    ink: hex(dark ? "#9AABFF" : "#0C23C7"),
    lit: hex(dark ? "#E6EBFF" : "#08145C"),
    bg: hex(bg),
  };
}

function fontFamily(): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--serif").trim();
  const first = raw.split(",")[0]?.replace(/["']/g, "").trim();
  return first || "Georgia";
}

type Model = {
  words: InstancedBufferGeometry;
  points: BufferGeometry;
  occluder: BufferGeometry;
  wordMat: ShaderMaterial;
  pointMat: ShaderMaterial;
  aspects: Float32Array;
  wordMark: BufferAttribute;
  pointMark: BufferAttribute;
  mask: Mask;
};

function buildModel(words: Samples, points: Samples, occ: BrainMesh, labels: string[], atlas: Atlas, tier: "A" | "B", mask: Mask): Model {
  const stream: string[] = [];
  for (const word of labels) {
    if (atlas.cells.has(word)) stream.push(word);
    if (stream.length >= words.count) break;
  }
  const n = stream.length;
  const quad = new PlaneGeometry(1, 1);
  const wordGeo = new InstancedBufferGeometry();
  wordGeo.index = quad.index;
  wordGeo.setAttribute("position", quad.getAttribute("position"));
  wordGeo.setAttribute("uv", quad.getAttribute("uv"));
  const brainPos = words.positions.slice(0, n * 3);
  const aBrain = new InstancedBufferAttribute(brainPos, 3);
  const aUV = new Float32Array(n * 4);
  const aAspect = new Float32Array(n);
  stream.forEach((word, i) => {
    const cell = atlas.cells.get(word)!;
    aUV[i * 4] = cell[0];
    aUV[i * 4 + 1] = cell[1];
    aUV[i * 4 + 2] = cell[2];
    aUV[i * 4 + 3] = cell[3];
    aAspect[i] = cell[4] * 0.82;
  });
  wordGeo.setAttribute("aBrain", aBrain);
  wordGeo.setAttribute("aBook", new InstancedBufferAttribute(brainPos.slice(), 3));
  wordGeo.setAttribute("aPage", new InstancedBufferAttribute(brainPos.slice(), 3));
  wordGeo.setAttribute("aCenter", new InstancedBufferAttribute(new Float32Array(n * 3), 3));
  wordGeo.setAttribute("aNormal", new InstancedBufferAttribute(words.normals.subarray(0, n * 3), 3));
  wordGeo.setAttribute("aUV", new InstancedBufferAttribute(aUV, 4));
  wordGeo.setAttribute("aAspect", new InstancedBufferAttribute(aAspect, 1));
  wordGeo.setAttribute("aRand", new InstancedBufferAttribute(words.rand.subarray(0, n), 1));
  wordGeo.setAttribute("aAO", new InstancedBufferAttribute(words.ao.subarray(0, n), 1));
  wordGeo.setAttribute("aKind", new InstancedBufferAttribute(new Float32Array(n), 1));
  const wordMark = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  wordGeo.setAttribute("aMark", wordMark);
  wordGeo.instanceCount = n;

  const np = points.count;
  const pointGeo = new BufferGeometry();
  const pos = points.positions.slice(0, np * 3);
  pointGeo.setAttribute("position", new BufferAttribute(pos, 3));
  pointGeo.setAttribute("aBrain", new BufferAttribute(pos.slice(), 3));
  const pointMark = new BufferAttribute(new Float32Array(np * 3), 3);
  pointGeo.setAttribute("aMark", pointMark);
  pointGeo.setAttribute("aNormal", new BufferAttribute(points.normals.subarray(0, np * 3), 3));
  pointGeo.setAttribute("aRand", new BufferAttribute(points.rand.subarray(0, np), 1));
  pointGeo.setAttribute("aAO", new BufferAttribute(points.ao.subarray(0, np), 1));

  const occluder = new BufferGeometry();
  occluder.setAttribute("position", new BufferAttribute(occluderPositions(occ), 3));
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
    uPivot: { value: new Vector3(0, 0, 0) },
    uDarkV: { value: pal.dark ? 1 : 0 },
    uTime: { value: 0 },
    uBook: { value: 0 },
    uPage: { value: 0 },
    uPointer: { value: new Vector3(9, 9, 9) },
    uPointerAmt: { value: 0 },
    uDrift: { value: 1 },
    uSpin: { value: 0 },
    uMark: { value: 0 },
    uMarkH: { value: 0.08 },
    uMP: { value: new Vector3(9, 9, 0) },
    uMPAmt: { value: 0 },
  };
  const colors = () => ({
    uInk: { value: pal.ink.clone() },
    uLit: { value: pal.lit.clone() },
    uBg: { value: pal.bg.clone() },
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
      uPageH: { value: 0.08 },
      uCore: { value: 0 },
      uAtlas: { value: texture },
    },
  });
  const pointMat = new ShaderMaterial({
    vertexShader: pointVert,
    fragmentShader: pointFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPivot: shared.uPivot,
      uDarkV: shared.uDarkV,
      uTime: shared.uTime,
      uPointer: shared.uPointer,
      uPointerAmt: shared.uPointerAmt,
      uDrift: shared.uDrift,
      uMark: shared.uMark,
      uMP: shared.uMP,
      uMPAmt: shared.uMPAmt,
      ...colors(),
      uPx: { value: 30 },
      uHoverAmt: { value: 0 },
      uScatter: { value: 0 },
    },
  });
  return { words: wordGeo, points: pointGeo, occluder, wordMat, pointMat, aspects: aAspect, wordMark, pointMark, mask };
}

function applyPalette(model: Model) {
  const p = readPalette();
  for (const material of [model.wordMat, model.pointMat]) {
    material.uniforms.uDarkV.value = p.dark ? 1 : 0;
    material.uniforms.uDark.value = p.dark ? 1 : 0;
    material.uniforms.uInk.value.copy(p.ink);
    material.uniforms.uLit.value.copy(p.lit);
    material.uniforms.uBg.value.copy(p.bg);
  }
}

const nextSlice = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function mountStage(opts: StageOptions): Promise<StageHandle> {
  const family = fontFamily();
  await document.fonts.ready.catch(() => undefined);
  const [surfaceMesh, occMesh] = await Promise.all([loadRQB(BRAIN_MESH_URL[opts.tier]), loadRQB(BRAIN_MESH_URL.occluder)]);
  const surface = meshSurface(surfaceMesh);
  const labels = cortexWords(TIERS[opts.tier].words);
  const [wordSamples, pointSamples, atlas, mask] = await Promise.all([
    surface.sample({ count: labels.length, seed: 3, bias: "crown", skip: REGION.STRUCT }, nextSlice),
    surface.sample({ count: TIERS[opts.tier].points, seed: 5, bias: "sulci" }, nextSlice),
    buildAtlas(labels, family, false),
    buildMask(family),
  ]);
  if (wordSamples.count < 8) throw new Error("cortex sample was empty");
  const model = buildModel(wordSamples, pointSamples, occMesh, labels, atlas, opts.tier, mask);
  await nextSlice();

  const renderer = new WebGLRenderer({
    canvas: opts.canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP[opts.tier]));

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.01, 50);
  camera.position.set(0, 0, 6.2);
  const group = new Group();
  const occ = new Mesh(model.occluder, new MeshBasicMaterial({ colorWrite: false }));
  const points = new Points(model.points, model.pointMat);
  points.frustumCulled = false;
  const words = new Mesh(model.words, model.wordMat);
  words.frustumCulled = false;
  points.renderOrder = 1;
  words.renderOrder = 2;
  group.add(occ, points, words);
  scene.add(group);

  const story: Story = poseFromProgress(0);
  const control = { value: false };
  const pointer = { has: false, ndc: new Vector2(9, 9) };
  const raycaster = new Raycaster();
  const target = new Vector3(9, 9, 9);
  const cur = new Vector3(9, 9, 9);
  const live = { time: 0, drift: 0, paused: false, amt: 0, tiltX: 0, tiltY: 0, over: false };
  const size = { width: 0, height: 0 };
  let markTimer = 0;

  const place = () => {
    const placed = placeMark(model.mask, size, model.aspects, model.wordMark.array as Float32Array, model.pointMark.array as Float32Array, story.camZ, story.fov);
    model.wordMark.needsUpdate = true;
    model.pointMark.needsUpdate = true;
    model.wordMat.uniforms.uMarkH.value = placed.wordH;
  };
  const resize = (width: number, height: number) => {
    if (width < 2 || height < 2) return;
    const first = size.width === 0;
    size.width = width;
    size.height = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = story.fov;
    camera.position.z = story.camZ;
    camera.updateProjectionMatrix();
    if (first) place();
    else {
      clearTimeout(markTimer);
      markTimer = window.setTimeout(place, 150);
    }
    if (!control.value) Object.assign(story, poseFromProgress(0));
  };

  const measure = () => {
    const rect = opts.canvas.parentElement?.getBoundingClientRect();
    return { width: Math.round(rect?.width ?? 0), height: Math.round(rect?.height ?? 0) };
  };

  const root = document.documentElement;
  const sync = () => {
    live.paused = root.classList.contains("hc-paused") || opts.capture;
    applyPalette(model);
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });

  const frame = (rawDt: number) => {
    const dt = opts.capture ? 0 : Math.min(0.05, rawDt);
    if (!live.paused) {
      live.time += dt;
      live.drift += dt * 0.045;
    }
    group.rotation.set(story.rotX + live.tiltX, story.rotY + live.drift, 0);
    group.position.set(story.offX, story.offY, 0);
    group.scale.setScalar(story.scale);
    occ.visible = story.mark < 0.04;
    group.updateMatrixWorld();
    if (camera.position.z !== story.camZ || camera.fov !== story.fov) {
      camera.position.z = story.camZ;
      camera.fov = story.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    let over = false;
    if (pointer.has && story.mark < 0.08) {
      raycaster.setFromCamera(pointer.ndc, camera);
      const hits = raycaster.intersectObject(occ, false);
      over = hits.length > 0;
      if (hits[0]) {
        target.copy(hits[0].point);
        occ.worldToLocal(target);
      }
    }
    const k = opts.capture ? 1 : 1 - Math.exp(-dt * 8);
    if (over) cur.lerp(target, opts.capture ? 1 : 1 - Math.exp(-dt * 14));
    live.amt += ((over ? 1 : 0) - live.amt) * k;
    const tx = pointer.has ? -Math.max(-1, Math.min(1, pointer.ndc.y)) * TILT_MAX : 0;
    const ty = pointer.has ? Math.max(-1, Math.min(1, pointer.ndc.x)) * TILT_MAX : 0;
    const kt = opts.capture ? 1 : 1 - Math.exp(-dt * 5.5);
    live.tiltX += (tx * (1 - story.mark) - live.tiltX) * kt;
    live.tiltY += (ty * (1 - story.mark) - live.tiltY) * kt;
    live.over = over;

    const wordUniforms = model.wordMat.uniforms;
    const pointUniforms = model.pointMat.uniforms;
    wordUniforms.uMark.value = story.mark;
    pointUniforms.uMark.value = story.mark;
    wordUniforms.uTime.value = live.time;
    pointUniforms.uTime.value = live.time;
    wordUniforms.uDrift.value = live.paused ? 0 : 1;
    pointUniforms.uDrift.value = live.paused ? 0 : 1;
    wordUniforms.uPointer.value.copy(cur);
    pointUniforms.uPointer.value.copy(cur);
    wordUniforms.uPointerAmt.value = live.amt;
    pointUniforms.uPointerAmt.value = live.amt;
    pointUniforms.uHoverAmt.value = live.amt;
    pointUniforms.uScatter.value = story.scatter;
    pointUniforms.uPx.value = TIERS[opts.tier].px * renderer.getPixelRatio() * (size.height / 720);
    renderer.render(scene, camera);
  };

  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    frame(dt);
  };
  const setRunning = (on: boolean) => {
    if (on && !raf) {
      last = 0;
      raf = requestAnimationFrame(loop);
    } else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const initial = measure();
  resize(initial.width, initial.height);
  frame(0);

  const io = new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting));
  io.observe(opts.canvas);
  const ro = new ResizeObserver(() => {
    const next = measure();
    if (next.width === size.width && Math.abs(next.height - size.height) < 2) return;
    resize(next.width, next.height);
  });
  if (opts.canvas.parentElement) ro.observe(opts.canvas.parentElement);

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const rect = opts.canvas.getBoundingClientRect();
    if (rect.width < 2) return;
    pointer.ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    pointer.has = true;
  };
  const onLeave = () => {
    pointer.has = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  requestAnimationFrame(() => opts.onLive());

  return {
    story,
    control,
    dispose() {
      setRunning(false);
      mo.disconnect();
      io.disconnect();
      ro.disconnect();
      clearTimeout(markTimer);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      const atlas = model.wordMat.uniforms.uAtlas.value as DataTexture | null;
      occ.material.dispose();
      model.words.dispose();
      model.points.dispose();
      model.occluder.dispose();
      model.wordMat.dispose();
      model.pointMat.dispose();
      atlas?.dispose();
      renderer.dispose();
    },
  };
}
