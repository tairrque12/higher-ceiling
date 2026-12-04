// One plate of deterministic grains in local drawing coordinates (positive y up).
// The brain maps these onto the cortex. The marginal study prints them enlarged.
export type Grain = {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  birth: number;
  weight: number;
  phase: number;
  lift: number;
  pen: number;
};
export type Study = 0 | 1 | 2;
const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function grainsFor(study: Study): Grain[] {
  const random = randomSource(1471 + study);
  const grains: Grain[] = [];
  function grain(
    x: number,
    y: number,
    fromX: number,
    fromY: number,
    birth: number,
    phase: number,
    lift = 0,
    pen = 0,
  ) {
    grains.push({ x, y, fromX, fromY, birth, phase, lift, pen, weight: 0.45 + random() * 0.55 });
  }

  if (study === 0) {
    // A narrow sheaf arrives from the margin, touches the surface, then opens
    // into interrupted wavefronts. Their crests retain the shape of the impact.
    for (let strand = 0; strand < 18; strand++) {
      const offset = strand / 17 - 0.5;
      for (let j = 0; j < 82; j++) {
        const u = (j + random()) / 82;
        const x = mix(-1.46, 0.12, u);
        const y =
          0.36 * (1 - u) ** 2 + Math.sin(u * TAU) * 0.075 + offset * (0.013 + 0.13 * (1 - u)) + random() * 0.009;
        grain(x, y, x - 0.52, y + 0.1, 0.26 * u, u, 0, strand % 5 === 0 ? strand + 1 : 0);
      }
    }
    for (let ring = 1; ring <= 28; ring++) {
      const r = ring / 28;
      const count = 14 + Math.round(148 * r);
      for (let j = 0; j < count; j++) {
        const a = (TAU * (j + random() * 0.48)) / count;
        if (r > 0.32 && Math.cos(3 * a + 2.5 * r) + random() * 0.68 < -0.56) continue;
        const ripple = r * (1 + 0.1 * Math.sin(3 * a + r * 2) + 0.055 * Math.cos(5 * a - r * 4));
        const x = 0.12 + 0.84 * ripple * Math.cos(a),
          y = 0.64 * ripple * Math.sin(a) + 0.12 * ripple * Math.cos(a);
        grain(x, y, 0.12, 0, 0.27 + 0.53 * r, r, 0, ring % 3 === 1 ? 50 + ring : 0);
      }
    }
  } else if (study === 1) {
    // Forks inherit the direction and birth time of their parent. Distinct
    // endpoints keep the field open; bundles only reunite at two collateral paths.
    type Site = [parent: number, x: number, y: number, radius: number, born: number];
    const sites: Site[] = [
      [-1, -0.61, -0.1, 0.062, 0.0],
      [0, -0.34, -0.07, 0.05, 0.12],
      [1, -0.04, 0.12, 0.04, 0.26],
      [2, 0.32, 0.1, 0.042, 0.4],
      [3, 0.61, 0.23, 0.031, 0.53],
      [4, 0.95, 0.18, 0.021, 0.66],
      [5, 1.23, 0.26, 0.012, 0.82],
      [2, -0.08, 0.37, 0.032, 0.42],
      [7, 0.14, 0.57, 0.02, 0.59],
      [8, 0.4, 0.65, 0.009, 0.76],
      [1, -0.17, -0.27, 0.035, 0.28],
      [10, 0.21, -0.33, 0.033, 0.41],
      [11, 0.55, -0.2, 0.022, 0.59],
      [12, 0.79, -0.31, 0.013, 0.72],
      [11, 0.46, -0.51, 0.012, 0.66],
      [3, 0.46, 0.4, 0.021, 0.58],
      [15, 0.78, 0.5, 0.012, 0.76],
      [5, 1.14, -0.06, 0.013, 0.82],
      [0, -0.88, 0.16, 0.028, 0.2],
      [18, -0.8, 0.43, 0.016, 0.37],
      [19, -0.61, 0.56, 0.009, 0.58],
      [18, -1.09, 0.34, 0.011, 0.46],
      [0, -0.98, -0.22, 0.022, 0.21],
      [22, -1.21, -0.16, 0.013, 0.45],
      [12, 0.81, 0.01, 0.012, 0.72],
      [7, -0.36, 0.48, 0.01, 0.61],
    ];
    function tract(parent: number, child: number, route: number, collateral = false) {
      const [grand, x0, y0, r0, t0] = sites[parent];
      const [, x1, y1, r1, t1] = sites[child];
      const dx = x1 - x0,
        dy = y1 - y0,
        length = Math.hypot(dx, dy);
      const prev = sites[Math.max(0, grand)];
      const angle0 = grand < 0 ? Math.atan2(dy, dx) - 0.3 : Math.atan2(y0 - prev[2], x0 - prev[1]);
      const bend = (route % 2 ? 0.48 : -0.4) * length;
      const count = collateral ? 4 : Math.round(5 + r1 * 140);
      for (let strand = 0; strand < count; strand++) {
        const offset = (strand + 0.5) / count - 0.5;
        const samples = Math.ceil(110 * length);
        for (let j = 0; j < samples; j++) {
          const u = (j + random() * 0.5) / samples,
            s = 1 - u;
          const neck = Math.sin(Math.PI * u);
          const x = mix(x0, x1, u) + neck * s * (Math.cos(angle0) * length * 0.42 - dx * 0.4);
          const y =
            mix(y0, y1, u) + neck * s * (Math.sin(angle0) * length * 0.42 - dy * 0.4) + bend * neck * u * 0.31;
          const r = offset * (mix(r0, r1, u) + 0.025 * neck) * 1.7 + (random() - 0.5) * 0.009;
          const birth = Math.min(0.8, mix(t0, t1, u));
          grain(
            x - (r * dy) / length,
            y + (r * dx) / length,
            x0,
            y0,
            birth,
            birth * 1.8,
            0,
            strand % 3 === 0 ? 100 + route * 16 + strand : 0,
          );
        }
      }
    }
    for (let i = 1; i < sites.length; i++) {
      const [parent, x, y, radius, born] = sites[i];
      tract(parent, i, i);
      // A few points arrive early around each junction and are recruited into
      // the surrounding fan, preserving a visible distinction between nodes and tracts.
      for (let j = 0; j < 35; j++) {
        const a = random() * TAU,
          r = radius * (0.6 + random() * 1.6);
        grain(
          x + r * Math.cos(a),
          y + r * Math.sin(a),
          x + r * 3 * Math.cos(a),
          y + r * 3 * Math.sin(a),
          Math.min(0.8, born),
          born,
        );
      }
    }
    tract(11, 3, 31, true);
    tract(8, 15, 32, true);
  } else {
    // Many rooted fibres turn through a shared saddle and open into an
    // asymmetric fan. The base stays put as the shoulder of the fold rises.
    for (let rib = 0; rib < 78; rib++) {
      const f = (rib + 0.5) / 78,
        side = f * 2 - 1;

      for (let j = 0; j < 80; j++) {
        const u = (j + random() * 0.85) / 80,
          s = 1 - u;
        const pleat = 0.74 + 0.26 * Math.cos(f * 3 * TAU + u * 1.2);
        const spread = 0.19 * s * s + 1.03 * Math.sin(u * Math.PI * 0.53) ** 1.65;
        const x = -0.37 + u * 0.58 + side * spread + 0.055 * Math.sin(f * 5 + u * 4) * u;
        const arch = 0.7 + 0.31 * Math.sin(f * Math.PI) - 0.5 * side * side;
        const y = -0.57 + u * arch + 0.27 * Math.sin(u * Math.PI) - side * 0.19 * u + 0.034 * pleat * u;
        const lift = u * u * (0.35 + 0.65 * Math.sin(f * Math.PI)) * pleat;
        const theta = random() * TAU,
          scatter = 0.24 + 0.64 * random();
        grain(
          x + (random() - 0.5) * 0.013,
          y,
          x + scatter * Math.cos(theta),
          y + scatter * 0.65 * Math.sin(theta),
          0.04 + 0.5 * u + 0.19 * Math.abs(side),
          u + 0.11 * f,
          lift,
          rib % 3 === 1 ? rib + 1 : 0,
        );
      }
    }
  }
  return grains;
}

export function grainTravel(progress: number, birth: number) {
  const t = Math.max(0, Math.min(1, (progress - birth) / 0.19));
  return t * t * (3 - 2 * t);
}
