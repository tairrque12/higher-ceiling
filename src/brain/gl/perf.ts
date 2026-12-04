/** Spec 12 stage 1. Present only behind ?perf=1, ?perf=2, or localStorage rqPerf=1. */

export type PerfFlag = 0 | 1 | 2;

export type GovernorStep = { t: number; from: number; to: number; fps: number };

export type RqPerf = {
  tier: string;
  dpr: number;
  canvasW: number;
  canvasH: number;
  points: number;
  frames: number;
  fps1s: number;
  rafDelta: { p50: number; p95: number; p99: number };
  cpuMs: { p50: number; p95: number };
  slowStops: number;
  governorSteps: GovernorStep[];
  blankFrames: number;
  gpuMs: number | null;
  thermal: null;
};

type Sample = { t: number; v: number };

function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function perfFlag(): PerfFlag {
  if (typeof location === "undefined") return 0;
  try {
    const query = new URLSearchParams(location.search).get("perf");
    if (query === "2") return 2;
    if (query === "1") return 1;
    if (localStorage.getItem("rqPerf") === "1") return 1;
  } catch {
    /* private mode */
  }
  return 0;
}

export function createPerf(tier: string, points: number) {
  const flag = perfFlag();
  const raf: Sample[] = [];
  const cpu: Sample[] = [];
  const state: RqPerf = {
    tier,
    dpr: 1,
    canvasW: 0,
    canvasH: 0,
    points,
    frames: 0,
    fps1s: 0,
    rafDelta: { p50: 0, p95: 0, p99: 0 },
    cpuMs: { p50: 0, p95: 0 },
    slowStops: 0,
    governorSteps: [],
    blankFrames: 0,
    gpuMs: null,
    thermal: null,
  };
  let overlay: HTMLPreElement | null = null;
  let painted = 0;
  if (flag && typeof document !== "undefined") {
    overlay = document.createElement("pre");
    overlay.id = "rq-perf";
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.cssText =
      "position:fixed;top:0;left:0;z-index:70;margin:0;padding:6px 8px;background:rgba(20,16,12,.82);color:#F7F4EE;font:11px/1.35 ui-monospace,SFMono-Regular,monospace;pointer-events:none;white-space:pre;max-width:min(92vw,28rem)";
    document.body.appendChild(overlay);
    (window as unknown as { __rqPerf?: RqPerf }).__rqPerf = state;
  }
  const trim = (buf: Sample[], now: number) => {
    const cut = now - 5000;
    while (buf.length && buf[0].t < cut) buf.shift();
  };
  return {
    flag,
    state,
    pushRaf(now: number, deltaMs: number) {
      if (!flag) return;
      raf.push({ t: now, v: deltaMs });
      trim(raf, now);
      state.frames += 1;
      state.fps1s = raf.reduce((n, sample) => n + (sample.t >= now - 1000 ? 1 : 0), 0);
      const values = raf.map((sample) => sample.v);
      state.rafDelta = {
        p50: round1(percentile(values, 0.5)),
        p95: round1(percentile(values, 0.95)),
        p99: round1(percentile(values, 0.99)),
      };
    },
    pushCpu(now: number, ms: number) {
      if (!flag) return;
      cpu.push({ t: now, v: ms });
      trim(cpu, now);
      const values = cpu.map((sample) => sample.v);
      state.cpuMs = { p50: round1(percentile(values, 0.5)), p95: round1(percentile(values, 0.95)) };
    },
    noteStop() {
      if (flag) state.slowStops += 1;
    },
    noteStep(step: GovernorStep) {
      if (flag) state.governorSteps.push(step);
    },
    noteBlank() {
      if (flag === 2) state.blankFrames += 1;
    },
    setGpu(ms: number | null) {
      if (flag) state.gpuMs = ms;
    },
    setView(dpr: number, width: number, height: number) {
      if (!flag) return;
      state.dpr = dpr;
      state.canvasW = width;
      state.canvasH = height;
    },
    paint(now: number) {
      if (!overlay || now - painted < 250) return;
      painted = now;
      const last = state.governorSteps[state.governorSteps.length - 1];
      overlay.textContent = [
        `tier ${state.tier}  dpr ${state.dpr.toFixed(2)}  ${state.canvasW}x${state.canvasH}  pts ${state.points}`,
        `fps1s ${state.fps1s}  frames ${state.frames}  slowStops ${state.slowStops}  blanks ${state.blankFrames}`,
        `raf p50 ${state.rafDelta.p50}  p95 ${state.rafDelta.p95}  p99 ${state.rafDelta.p99} ms`,
        `cpu p50 ${state.cpuMs.p50}  p95 ${state.cpuMs.p95} ms  gpu ${state.gpuMs == null ? "null" : `${state.gpuMs.toFixed(2)} ms`}`,
        `steps ${state.governorSteps.length}${last ? `  last ${last.from.toFixed(2)}->${last.to.toFixed(2)}` : ""}`,
        "thermal null",
      ].join("\n");
    },
    dispose() {
      overlay?.remove();
      overlay = null;
    },
  };
}
