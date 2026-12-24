/** Draws the room. One rectangle, two photographs of the scene blended in WebGL, light and film grain on top. */
import { align, cover, invert, keys, knob, leaf, matrix, openFrames, opening, panel, PANEL_SIZE, size, smooth, walk, type Point, type Shot, type View } from "./camera";

export const frameUrl = (view: View, name: string) => `/door/${size(view).folder}/${name}.webp`;
export const viewFor = (width: number, height: number): View => (width / height < 1.05 ? "tall" : "wide");
const OPEN_MS = 4600;

const VERTEX = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v;
uniform sampler2D a,b;
uniform vec2 screen;uniform vec3 fit;uniform vec3 ma,mb;uniform float tall,blend,light,dim,seed;uniform vec2 rest;
uniform mat3 face,fa,fb,wa;uniform float swing;uniform vec2 knob;
vec2 on(mat3 m,vec2 q){vec3 r=m*vec3(q,1.);return r.xy/r.z;}
float inside(vec2 q,float r){float reach=knob.x*step(abs(q.y-knob.y),.024);vec2 d=min(q+vec2(r+reach,r*.5),1.+vec2(r*.5)-q)/fwidth(q.x+q.y);return clamp(min(d.x,d.y),0.,1.);}
float hash(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
void main(){
  vec2 p=(v*screen-fit.yz)/fit.x;
  vec2 ua=p*ma.x+ma.yz,ub=p*mb.x+mb.yz;ua.y/=tall;ub.y/=tall;
  vec3 ca=texture2D(a,ua).rgb,cb=texture2D(b,ub).rgb;
  vec2 e=smoothstep(vec2(0.),vec2(.09),ub)*smoothstep(vec2(0.),vec2(.09),1.-ub);
  vec3 c=mix(ca,cb,blend*(mb.x>1.001?e.x*e.y:1.));
  if(swing>.5){
    // The door turns, so it is matched face to face in both pictures. Where it has just left, the later picture shows what is behind it.
    vec2 q=on(face,p),wall=ua;wall.y*=tall;
    c=mix(c,cb,inside(on(wa,wall),.03));
    vec2 da=on(fa,q),db=on(fb,q);da.y/=tall;db.y/=tall;
    c=mix(c,mix(texture2D(a,da).rgb,texture2D(b,db).rgb,blend),inside(q,.004));
  }
  float warm=smoothstep(.05,.4,c.r-c.b);
  c+=c*warm*light;
  c*=1.-dim*(1.-smoothstep(.5,.95,v.y));
  c*=1.-rest.x*(1.-smoothstep(.2,.52,mix(v.x*1.05,v.y,rest.y)));
  c+=(hash(v*screen+seed)+hash(v*screen+seed+7.)-1.)*.022;
  gl_FragColor=vec4(c,1.);
}`;

const savesData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

type Options = { canvas: HTMLCanvasElement; name: HTMLElement; still: () => boolean; onWalk: (u: number, view: View, width: number, height: number) => void };

export class Stage {
  private gl: WebGLRenderingContext | null;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private textures = new Map<string, WebGLTexture>();
  /** Compressed pictures, and the few being unpacked. Only pictures near the visitor stay on the graphics card. */
  private blobs = new Map<string, Promise<ImageBitmap | null>>();
  private raw = new Map<string, Promise<Blob | null>>();
  private view: View = "wide";
  private w = 1;
  private h = 1;
  private now = 0;
  private target = 0;
  private near = -1;
  private charge = 0;
  private chargeTo = 0;
  private open = -1;
  private loop = 0;
  private moved = 0;
  private lit = false;
  private waiting = false;
  private last = 0;
  private dead = false;

  constructor(private readonly o: Options) {
    this.gl = o.canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (this.gl) this.compile(this.gl);
    o.canvas.addEventListener("webglcontextlost", this.lost);
    addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.wake);
    this.resize();
  }

  private compile(gl: WebGLRenderingContext) {
    gl.getExtension("OES_standard_derivatives");
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const name of ["a", "b", "screen", "fit", "ma", "mb", "tall", "blend", "light", "dim", "seed", "rest", "face", "fa", "fb", "wa", "swing", "knob"]) this.at[name] = gl.getUniformLocation(program, name);
    gl.uniform1i(this.at.a!, 0); gl.uniform1i(this.at.b!, 1);
  }

  /** If the graphics context goes away, the plain photograph underneath takes over. */
  private lost = () => { this.gl = null; this.o.canvas.classList.remove("ready"); };

  private resize = () => {
    this.w = this.o.canvas.clientWidth || innerWidth;
    this.h = this.o.canvas.clientHeight || innerHeight;
    const view = viewFor(this.w, this.h);
    if (view !== this.view) { this.view = view; this.raw.clear(); this.blobs.clear(); this.forget(); }
    const ratio = Math.min(devicePixelRatio || 1, view === "tall" ? 2.6 : 2);
    this.o.canvas.width = Math.round(this.w * ratio); this.o.canvas.height = Math.round(this.h * ratio);
    this.gl?.viewport(0, 0, this.o.canvas.width, this.o.canvas.height);
    this.near = -1;
    void this.hold("k0").then(() => { if (!this.lit) { this.lit = true; this.moved = performance.now(); } this.wake(); this.ahead(); });
    if (this.open >= 1) void this.hold(`o${openFrames - 1}`);
    this.wake();
  };

  private forget() { for (const t of this.textures.values()) this.gl?.deleteTexture(t); this.textures.clear(); }

  private put(key: string, image: TexImageSource) {
    const gl = this.gl; if (!gl) return;
    const t = this.textures.get(key) ?? gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.textures.set(key, t);
  }

  private fetch(name: string) {
    let blob = this.raw.get(name);
    if (!blob) {
      blob = globalThis.fetch(frameUrl(this.view, name)).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
      this.raw.set(name, blob);
      // A picture that failed to download can be asked for again.
      void blob.then((b) => { if (!b && this.raw.get(name) === blob) this.raw.delete(name); });
    }
    return blob;
  }
  /** Once the page has loaded and is quiet, download the rest of the walk, unless the visitor is saving data. Until then each picture comes when it is needed. */
  private ahead() {
    if (this.waiting) return;
    this.waiting = true;
    const go = () => setTimeout(() => { if (!this.dead && !savesData()) for (let i = 1; i < keys; i++) void this.fetch(`k${i}`); this.waiting = false; }, 1200);
    if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
  }
  /** Download the opening ahead of time, still compressed. */
  prepare() { for (let i = 0; i < openFrames; i++) void this.fetch(`o${i}`); }

  /** Unpack one picture onto the graphics card, then let go of the copy in memory. */
  private async hold(name: string) {
    if (this.textures.has(name)) return;
    const { view } = this;
    let bitmap = this.blobs.get(name);
    if (!bitmap) { bitmap = this.fetch(name).then((b) => (b ? createImageBitmap(b) : null)).catch(() => null); this.blobs.set(name, bitmap); }
    const image = await bitmap;
    if (this.blobs.get(name) !== bitmap) return;
    this.blobs.delete(name);
    if (!image) return;
    if (!this.dead && view === this.view) { this.put(name, image); this.wake(); }
    image.close();
  }
  /** While walking, keep the pictures around the visitor and drop the rest. */
  private keepNear() {
    const at = Math.round(this.now * (keys - 1));
    if (at === this.near || this.open >= 0) return;
    this.near = at;
    for (const i of [at, at + 1, at - 1, at + 2, at - 2]) if (i >= 0 && i < keys) void this.hold(`k${i}`);
    for (const [name, t] of this.textures) if (Math.abs(+name.slice(1) - at) > 3) { this.gl?.deleteTexture(t); this.textures.delete(name); }
  }

  walkTo(u: number) { this.target = u; if (this.o.still()) this.now = u; this.wake(); }
  /** 0 to 1. The light behind the door grows as the form fills in. */
  glow(n: number) { this.chargeTo = n; this.wake(); }

  /** Swing the door open. Resolves when it is fully open. */
  async swing(onLight: () => void): Promise<void> {
    this.now = this.target = 1;
    const last = openFrames - 1;
    if (!this.gl || this.o.still()) {
      await this.hold(`o${last}`); this.open = 1; this.chargeTo = this.charge = 0; this.wake(); onLight(); return;
    }
    // A slow connection gets a short wait, then the open door without the swing.
    const ready = await Promise.race([Promise.all([0, 1, 2, 3, 4, 5].map((i) => this.hold(`o${i}`))).then(() => true), new Promise<boolean>((r) => setTimeout(r, 2500, false))]);
    if (!ready) { await this.hold(`o${last}`); this.open = 1; this.wake(); onLight(); return; }
    this.chargeTo = 0;
    const start = performance.now();
    let told = false;
    await new Promise<void>((done) => {
      const step = (t: number) => {
        if (this.dead) return done();
        this.open = Math.min(1, Math.max(0, (t - start) / OPEN_MS));
        const f = Math.floor(this.open * last);
        for (let i = f; i < Math.min(f + 8, openFrames); i++) void this.hold(`o${i}`);
        for (const key of this.textures.keys()) if (key[0] === "k" || +key.slice(1) < f - 3) { this.gl?.deleteTexture(this.textures.get(key)!); this.textures.delete(key); }
        if (!told && this.open > 0.62) { told = true; onLight(); }
        this.wake();
        if (this.open < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
    await this.hold(`o${last}`);
  }

  private wake = () => { if (!this.loop && !this.dead && !document.hidden) this.loop = requestAnimationFrame(this.tick); };

  private tick = (time: number) => {
    this.loop = 0;
    const dt = Math.min(50, time - this.last || 16); this.last = time;
    const gap = this.target - this.now;
    this.now = Math.abs(gap) < 0.0004 ? this.target : this.now + gap * (1 - Math.exp(-dt / 110));
    const more = this.chargeTo - this.charge;
    this.charge = Math.abs(more) < 0.004 ? this.chargeTo : this.charge + more * (1 - Math.exp(-dt / 260));
    this.keepNear();
    this.draw(time);
    const moving = this.now !== this.target || this.charge !== this.chargeTo;
    // The light breathes, slowly enough that twenty frames a second is plenty.
    if (moving) { this.moved = time; this.wake(); }
    // It settles within five seconds of the visitor stopping, so nothing moves while they read.
    else if (!this.o.still() && this.gl && time - this.moved < 5000) setTimeout(this.wake, 50);
  };

  private nearest(prefix: string, i: number): number {
    for (let n = 0; n < 60; n++) { if (this.textures.has(prefix + (i - n))) return i - n; if (this.textures.has(prefix + (i + n))) return i + n; }
    return -1;
  }

  private draw(time: number) {
    const { view, w, h } = this, opened = this.open >= 0;
    const live = opened ? opening(view, this.open) : { ...walk(view, this.now), angle: 0 };
    const fit = cover(view, w, h, this.now, Math.max(0, this.open));
    if (!opened) this.o.onWalk(this.now, view, w, h);
    const corners = panel(view, live, live.angle).map(([x, y]): Point => [fit.x + x * fit.scale, fit.y + y * fit.scale]);
    this.o.name.style.transform = matrix(PANEL_SIZE.width, PANEL_SIZE.height, corners);
    this.o.name.style.setProperty("--day", String(Math.max(0, Math.min(1, (live.angle - 22) / 26))));

    const gl = this.gl; if (!gl) return;
    const prefix = opened ? "o" : "k", steps = (opened ? openFrames : keys) - 1;
    const place = (opened ? this.open : this.now) * steps;
    const i = this.nearest(prefix, Math.floor(place));
    if (i < 0) return;
    const j = this.textures.has(prefix + (i + 1)) && i === Math.floor(place) ? i + 1 : i;
    const from = (n: number): Shot => (opened ? opening(view, n / steps) : walk(view, n / steps));
    const set = (name: "ma" | "mb", n: number) => { const m = align(view, from(n), live); gl.uniform3f(this.at[name]!, m.s, m.x, m.y); };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.textures.get(prefix + i)!); set("ma", i);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.textures.get(prefix + j)!); set("mb", j);
    gl.uniform1f(this.at.swing!, opened && j !== i ? 1 : 0);
    if (opened && j !== i) {
      const a = opening(view, i / steps), b = opening(view, j / steps), mat = (name: string, m: number[]) => gl.uniformMatrix3fv(this.at[name]!, false, m);
      const fa = leaf(view, a, a.angle);
      gl.uniform2f(this.at.knob!, ...knob(view, live, live.angle));
      mat("face", invert(leaf(view, live, live.angle))); mat("fa", fa); mat("fb", leaf(view, b, b.angle)); mat("wa", invert(fa));
    }
    const pic = size(view), breath = this.o.still() || opened ? 0 : (Math.sin(time / 1700) * 0.07 + Math.sin(time / 730) * 0.025) * Math.min(1, Math.max(0, (4900 - time + this.moved) / 1800));
    gl.uniform2f(this.at.screen!, w, h);
    gl.uniform3f(this.at.fit!, fit.scale, fit.x, fit.y);
    gl.uniform1f(this.at.tall!, pic.height / pic.width);
    gl.uniform1f(this.at.blend!, j === i ? 0 : place - i);
    gl.uniform1f(this.at.light!, breath + this.charge * 0.55);
    // On a phone the words sit over the door, so the room steps back while they are read.
    gl.uniform1f(this.at.dim!, view === "tall" && !opened ? 0.62 * Math.min(1, this.now / 0.2) * Math.min(1, Math.max(0.25, (1 - this.now) / 0.2)) : 0);
    // Once the ceiling is up, its light settles so the thank-you is easy to read.
    gl.uniform2f(this.at.rest!, opened ? 0.6 * smooth((this.open - 0.6) / 0.34) : 0, view === "tall" ? 1 : 0);
    gl.uniform1f(this.at.seed!, (time / 50) % 97);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.o.canvas.classList.add("ready");
  }

  destroy() {
    this.dead = true; cancelAnimationFrame(this.loop); this.forget();
    this.o.canvas.removeEventListener("webglcontextlost", this.lost);
    removeEventListener("resize", this.resize); document.removeEventListener("visibilitychange", this.wake);
  }
}
