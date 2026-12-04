import {
  BufferAttribute,
  BufferGeometry,
  Points,
  LineSegments,
  Group,
  ShaderMaterial,
  Vector4,
  Color,
} from "three";
import type { BrainMesh } from "../brain/rqb";
import { grainsFor, type Study } from "../engraving";

// Sample the front face of the MRI mesh once. Mapping on the actual folded
// surface preserves depth as the camera turns through the three experiences.
function corticalDepth(mesh: BrainMesh) {
  const size = 100,
    grid = new Float32Array(size * size);
  const scale = (size - 1) / 2.7;
  const cell = (v: number) => Math.min(size - 1, Math.max(0, Math.round((v + 1.35) * scale)));
  for (let i = 0; i < mesh.n; i++) {
    const [x, y, z] = mesh.pos.subarray(3 * i, 3 * i + 3);
    if (z <= 0) continue;
    const col = cell(x),
      row = cell(y);
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const at = (row + dy) * size + col + dx;
        if (at >= 0 && at < grid.length) grid[at] = Math.max(grid[at], z);
      }
  }
  // Smooth the envelope between adjacent mesh vertices; a line etched across
  // a sulcus retains its curvature instead of jumping between depth cells.
  const smooth = grid.slice();
  for (let y = 2; y < size - 2; y++)
    for (let x = 2; x < size - 2; x++) {
      let sum = 0,
        weights = 0;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const z = grid[(y + j) * size + x + i];
          if (z > 0) {
            const w = 1 / (1 + i * i + j * j);
            sum += w * z;
            weights += w;
          }
        }
      smooth[y * size + x] = weights ? sum / weights : 0.24;
    }
  return (x: number, y: number) => {
    const col = Math.min(size - 2, Math.max(0, (x + 1.35) * scale));
    const row = Math.min(size - 2, Math.max(0, (y + 1.35) * scale));
    const i = Math.floor(col),
      j = Math.floor(row),
      u = col - i,
      v = row - j;
    return (
      (1 - v) * ((1 - u) * smooth[j * size + i] + u * smooth[j * size + i + 1]) +
      v * ((1 - u) * smooth[(j + 1) * size + i] + u * smooth[(j + 1) * size + i + 1])
    );
  };
}

export function makeEtching(mesh: BrainMesh, coarse: boolean) {
  const depth = corticalDepth(mesh);
  const target: number[] = [],
    source: number[] = [],
    detail: number[] = [],
    relief: number[] = [];
  const segments: number[] = [];
  const runs: { grains: number; indices: number }[] = [];
  // The first network junction sits inside the retained discovery wave. Its
  // upper limb ends at the foot of the third study's emerging fold.
  const placement = [
    { x: -0.48, y: 0.14, sx: 0.72, sy: 0.81 },
    { x: 0.1, y: 0.23, sx: 0.81, sy: 0.89 },
    { x: 0.24, y: 0.48, sx: 0.74, sy: 0.82 },
  ];
  for (const stage of [0, 1, 2] as Study[]) {
    const site = placement[stage];
    let prevPen = 0,
      prevX = 0,
      prevY = 0;
    grainsFor(stage).forEach((g, i) => {
      if (coarse && i % 2) return;
      const x = site.x + g.x * site.sx,
        y = site.y + g.y * site.sy;
      const ax = site.x + g.fromX * site.sx,
        ay = site.y + g.fromY * site.sy;
      const z = depth(x, y) + 0.055;
      const vertex = target.length / 3;
      if (g.pen && prevPen === g.pen && Math.hypot(x - prevX, y - prevY) < 0.16) segments.push(vertex - 1, vertex);
      prevPen = g.pen;
      prevX = x;
      prevY = y;
      target.push(x, y, z);
      source.push(ax, ay, depth(ax, ay) + 0.065);
      detail.push(stage, g.birth, g.phase, g.weight);
      relief.push(g.lift);
    });
    runs.push({ grains: target.length / 3, indices: segments.length });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(target), 3));
  geometry.setAttribute("aSource", new BufferAttribute(new Float32Array(source), 3));
  geometry.setAttribute("aGrain", new BufferAttribute(new Float32Array(detail), 4));
  geometry.setAttribute("aLift", new BufferAttribute(new Float32Array(relief), 1));
  const uniforms = {
    uChapter: { value: new Vector4() },
    uClock: { value: 0 },
    uPixel: { value: 1 },
    uBlue: { value: new Color() },
    uLit: { value: new Color() },
    uWarm: { value: new Color() },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aSource;
      attribute vec4 aGrain;
      attribute float aLift;
      uniform vec4 uChapter;
      uniform float uPixel,uClock;
      varying float vAlpha,vFlash,vWarm;
      void main(){
        float stage=aGrain.x;
        float p=stage<.5?uChapter.x:stage<1.5?uChapter.y:uChapter.z;
        float travel=smoothstep(aGrain.y,aGrain.y+.19,p);
        vec3 pt=mix(aSource,position,travel);
        pt.y+=sin(travel*3.14159)*.075;
        float crest=(.37*uChapter.z+.63*uChapter.w)*aLift;
        pt+=vec3(-.13*crest,.33*crest,.36*crest);
        float packet=fract(aGrain.z*1.6-p*1.8-uClock*.13);
        vFlash=pow(max(0.,1.-abs(packet-.5)*2.),7.)*travel;
        vAlpha=smoothstep(0.,.25,travel)*(.58+.42*aGrain.w);
        if(stage<.5){
          vAlpha*=1.-.48*uChapter.y;
          // Retain the point of contact; the long incoming tail dissipates.
          vAlpha*=1.-smoothstep(.68,1.,uChapter.x)*.72*(1.-smoothstep(-1.5,-.60,position.x));
        }
        if(stage<1.5) vAlpha*=1.-.48*uChapter.z;
        vWarm=stage>1.5 ? smoothstep(.05,.59,aLift)*(.84*uChapter.z+.16*uChapter.w) : 0.;
        vec4 mv=modelViewMatrix*vec4(pt,1.);
        gl_PointSize=clamp(uPixel*(.72+.95*aGrain.w+.95*vFlash+.33*vWarm)/(-mv.z),1.,8.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 uBlue,uLit,uWarm;
      varying float vAlpha,vFlash,vWarm;
      void main(){
        float ink=1.-smoothstep(.13,.51,distance(gl_PointCoord,vec2(.5)));
        if(ink*vAlpha<.014) discard;
        vec3 pigment=mix(uBlue,uLit,vFlash*.79);
        gl_FragColor=vec4(mix(pigment,uWarm,vWarm),ink*vAlpha);
      }`,
  });
  const points = new Points(geometry, material);
  points.renderOrder = 4;
  points.frustumCulled = false;
  const fibres = new BufferGeometry();
  // Both primitives use exactly the same attributes, scroll clock and positions.
  for (const name of Object.keys(geometry.attributes)) fibres.setAttribute(name, geometry.getAttribute(name));
  fibres.setIndex(segments);
  const filamentMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: material.vertexShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
      uniform vec3 uBlue,uLit,uWarm;
      varying float vAlpha,vFlash,vWarm;
      void main(){
        if(vAlpha<.02) discard;
        gl_FragColor=vec4(mix(mix(uBlue,uLit,vFlash),uWarm,vWarm),vAlpha*(.42+.49*vFlash));
      }`,
  });
  const lines = new LineSegments(fibres, filamentMaterial);
  lines.frustumCulled = false;
  lines.renderOrder = 3;
  const field = new Group();
  field.add(lines, points);
  return {
    field,
    uniforms,
    reveal(stage: Study) {
      geometry.setDrawRange(0, runs[stage].grains);
      fibres.setDrawRange(0, runs[stage].indices);
    },
    dispose() {
      fibres.dispose();
      geometry.dispose();
      material.dispose();
      filamentMaterial.dispose();
    },
  };
}
