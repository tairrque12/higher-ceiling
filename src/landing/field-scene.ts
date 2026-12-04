import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { copy } from "../copy";

export type Span = { start: number; end: number };

export type StorySpans = {
  hook: Span;
  problem: Span;
  windows: Span;
  how: Span;
  close: Span;
};

const PLANES = copy.hero.paths.map((path) => path.src);
const XS = [-3.15, -1.05, 1.05, 3.15];

function clamp(v: number, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function local(p: number, span: Span) {
  return clamp((p - span.start) / Math.max(0.0001, span.end - span.start));
}

function readBg() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  return new Color(raw || "#f3f1e9");
}

function readAccent() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  return new Color(raw || "#344eaa");
}

export function mountField(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 40);
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = SRGBColorSpace;
  scene.background = readBg();

  const geometry = new PlaneGeometry(1.72, 2.29);
  const meshes: Mesh[] = PLANES.map((_, index) => {
    const material = new MeshBasicMaterial({ color: readBg() });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(XS[index], 0, 0);
    mesh.rotation.y = index % 2 === 0 ? -0.14 : 0.14;
    scene.add(mesh);
    return mesh;
  });

  const frameGeo = new BufferGeometry();
  const hw = 0.96;
  const hh = 1.26;
  frameGeo.setAttribute(
    "position",
    new Float32BufferAttribute(
      [-hw, -hh, 0, hw, -hh, 0, hw, -hh, 0, hw, hh, 0, hw, hh, 0, -hw, hh, 0, -hw, hh, 0, -hw, -hh, 0],
      3,
    ),
  );
  const frameMat = new LineBasicMaterial({ color: readAccent() });
  const frame = new LineSegments(frameGeo, frameMat);
  frame.visible = false;
  scene.add(frame);

  const loader = new TextureLoader();
  let disposed = false;
  const draw = () => renderer.render(scene, camera);
  PLANES.forEach((src, index) => {
    loader.load(src, (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.colorSpace = SRGBColorSpace;
      const material = meshes[index].material as MeshBasicMaterial;
      material.map = texture;
      material.color.set("#ffffff");
      material.needsUpdate = true;
      draw();
    });
  });

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, width < 800 ? 1.25 : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  function paintTheme() {
    scene.background = readBg();
    frameMat.color.copy(readAccent());
    meshes.forEach((mesh) => {
      const material = mesh.material as MeshBasicMaterial;
      if (!material.map) material.color.copy(readBg());
    });
  }

  function look(x: number, y: number, z: number, tx: number, ty = 0) {
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, 0);
  }

  function showFrame(index: number, open: number) {
    const mesh = meshes[index];
    frame.visible = true;
    frame.position.set(mesh.position.x, mesh.position.y, 0.08);
    const scale = 1.04 + open * 0.12;
    frame.scale.set(scale, scale, 1);
    meshes.forEach((plane, i) => {
      const target = i === index ? 0 : i % 2 === 0 ? -0.14 : 0.14;
      plane.rotation.y = lerp(plane.rotation.y, target, 0.35);
    });
  }

  function setProgress(p: number, spans: StorySpans) {
    const hookT = local(p, spans.hook);
    const problemT = local(p, spans.problem);
    const winT = local(p, spans.windows);
    const howT = local(p, spans.how);
    const closeT = local(p, spans.close);

    if (p < spans.problem.start) {
      const x = XS[0];
      look(x, 0.04, lerp(4.6, 2.85, hookT), x, 0);
      showFrame(0, hookT);
    } else if (p < spans.windows.start) {
      look(lerp(XS[0], 0, problemT), lerp(0.05, 0.55, problemT), lerp(2.9, 8.4, problemT), 0, 0);
      frame.visible = problemT < 0.45;
      if (frame.visible) showFrame(0, 1 - problemT);
    } else if (p < spans.how.start) {
      const slot = Math.min(3, Math.floor(winT * 4));
      const within = winT * 4 - slot;
      const x0 = XS[slot];
      const x1 = XS[Math.min(3, slot + 1)];
      const glide = slot === 3 ? 0 : clamp((within - 0.62) / 0.38);
      const x = lerp(x0, x1, glide);
      const dolly = 3.15 - Math.sin(Math.min(within, 1) * Math.PI) * 0.28;
      look(x, 0, dolly, x, 0);
      showFrame(slot, 0.35 + Math.sin(within * Math.PI) * 0.4);
    } else if (p < spans.close.start) {
      look(0, lerp(0.35, 1.35, howT), lerp(6.2, 9.6, howT), 0, 0.1);
      frame.visible = false;
    } else {
      look(lerp(0, 1.8, closeT), lerp(1.35, 1.7, closeT), lerp(9.6, 12, closeT), 0, 0);
      frame.visible = false;
    }
    renderer.render(scene, camera);
  }

  resize();
  const onResize = () => resize();
  window.addEventListener("resize", onResize);

  return {
    resize,
    paintTheme,
    setProgress,
    dispose() {
      disposed = true;
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      meshes.forEach((mesh) => {
        const material = mesh.material as MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
      });
      renderer.dispose();
    },
  };
}
