// Engraving shaders, ported from the S-002 v0.3.1 prototype (sculpted brain). Stipple density and darkness follow the
// sulcus AO term; Lambert from the upper left plus a silhouette rim; dark mode inverts so lit gyri
// glow cream. Depth fog fades toward the page background.

const ROT_Y = /* glsl */ `
uniform vec3 uPivot;
vec3 rotY(vec3 p, float a) {
  p -= uPivot;
  float c = cos(a), s = sin(a);
  return uPivot + vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}`;

export const wordVert = /* glsl */ `
uniform float uTime, uBook, uPage, uDive, uPointerAmt, uHover, uSize, uDrift, uCore, uPageH, uDarkV, uSpin, uMark, uMarkH, uMPAmt, uRelease, uMarkOffset;
uniform vec3 uPointer, uMP;
attribute vec3 aBrain, aNormal, aBook, aPage, aCenter, aMark;
attribute vec4 aUV;
attribute float aAspect, aRand, aKind, aAO, aLine; // aKind: 0 surface word, 1 core word. aLine: 0 wordmark, 1 think, 2 dream
varying vec2 vUv;
varying float vAlpha, vLight, vGlow, vMark, vNear;
${ROT_Y}
void main() {
  float dp = distance(aBrain, uPointer);
  float f = uPointerAmt * exp(-dp * dp / 0.06);
  vec3 b = aBrain + aNormal * (f * 0.16 + sin(uTime * 0.55 + aRand * 6.283) * 0.006 * uDrift);
  vec4 wb = modelMatrix * vec4(b, 1.0);
  vec3 nW = normalize(mat3(modelMatrix) * aNormal);
  float tb = clamp(uBook * 1.5 - aRand * 0.5, 0.0, 1.0); tb = tb * tb * (3.0 - 2.0 * tb);
  float tp = clamp(uPage * 1.5 - aRand * 0.5, 0.0, 1.0); tp = tp * tp * (3.0 - 2.0 * tp);
  vec3 bookW = rotY(aBook, uSpin);
  vec3 w = mix(wb.xyz, bookW, tb);
  w = mix(w, aPage, tp);
  vec2 releaseDir = normalize(vec2(abs(w.x) + .28, w.y + .08));
  w += vec3(releaseDir * (7.0 + aRand * 3.0), (aRand - .5) * 1.2) * uRelease * (1.0 - uMark);
  // the colophon pours in three beats. Every particle has landed when uMark is 1.
  float delay = aLine * 0.16;
  float span = max(0.001, 1.0 - delay);
  float u = clamp((uMark - delay) / span, 0.0, 1.0);
  float tm = clamp(u * 1.7 - aRand * 0.7, 0.0, 1.0); tm = tm * tm * (3.0 - 2.0 * tm);
  vMark = tm;
  vec3 ctrl = vec3(mix(w.x, aMark.x, 0.35), min(w.y, aMark.y) - 0.55 - aRand * 0.35, (w.z + aMark.z) * 0.5 + 0.5);
  w = (1.0 - tm) * (1.0 - tm) * w + 2.0 * tm * (1.0 - tm) * ctrl + tm * tm * aMark;
  vec2 md = aMark.xy - uMP.xy;
  float f2 = uMPAmt * tm * exp(-dot(md, md) / 0.06);
  w += vec3(md * f2 * 1.5, f2 * 0.12);
  // quad axes: tangent to the surface on the brain, camera-facing as a cluster or a page
  vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), nW) + vec3(1e-4, 0.0, 0.0));
  vec3 U = normalize(cross(nW, R));
  float flat_ = max(max(max(tb, tp), aKind), tm);
  R = normalize(mix(R, vec3(1.0, 0.0, 0.0), flat_));
  U = normalize(mix(U, vec3(0.0, 1.0, 0.0), flat_));
  float sm = aKind > 0.5 ? 1.0 : (fract(aRand * 31.7) < 0.1 ? 1.75 : (fract(aRand * 31.7) < 0.35 ? 1.2 : 0.9));
  float h = aKind > 0.5 ? uSize * 1.7 : mix(uSize * sm * (1.0 + f * 0.9 + uHover * 0.25) * mix(1.0, 0.62, tb), uPageH, tp);
  h = mix(h, uMarkH * mix(1.0, sm, 0.35) * (1.0 + f2 * 1.9), tm);
  vec3 pos = w + R * position.x * h * aAspect + U * position.y * h;
  vec3 toCam = normalize(cameraPosition - w);
  float facing = dot(nW, toCam);
  vLight = clamp(dot(nW, normalize(vec3(-0.5, 0.8, 0.6))) * 0.5 + 0.5, 0.0, 1.0);
  float back = smoothstep(-0.15, 0.35, (bookW.z - rotY(aCenter, uSpin).z) / max(0.05, distance(aBook, aCenter))) * 0.85 + 0.15;
  float a = mix(smoothstep(-0.25, 0.3, facing), 1.0, flat_) * mix(1.0, back, tb * (1.0 - tp));
  a *= mix(1.0, uCore, aKind);
  float ink = mix(0.72, 1.0, fract(aRand * 13.7));
  float shade = mix(uDarkV > 0.5 ? 0.6 + 0.4 * vLight + aAO * 0.3 : 0.55 + 0.45 * (1.0 - vLight) + aAO * 0.35, 1.0, flat_);
  vAlpha = a * ink * clamp(shade, 0.0, 1.0) * (1.0 - 0.3 * tp * step(0.6, fract(aRand * 7.0)));
  float keep = step(fract(aRand * 3.17), 0.13);
  vAlpha *= mix(1.0, mix(0.6 + 0.35 * fract(aRand * 5.3), max(keep, 0.45), clamp(f2 * 1.2, 0.0, 1.0)), tm);
  vGlow = (f + uHover * 0.35) * (1.0 - tm) + f2 * 0.45 * uDarkV;
  vNear = f * (1.0 - tm);
  vUv = aUV.xy + uv * aUV.zw;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  gl_Position.y -= uMarkOffset * tm * gl_Position.w;
}`;

export const wordFrag = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uInk, uLit, uBg, uPrimary;
uniform float uOpacity, uDark, uAtlasWord, uHoverWarm;
uniform vec3 uWarm;
varying vec2 vUv;
varying float vAlpha, vLight, vGlow, vMark, vNear;
void main() {
  float t = smoothstep(0.08, 0.55, texture2D(uAtlas, vUv).r);
  float a = t * vAlpha * uOpacity;
  if (a < 0.02) discard;
  vec3 c = mix(uInk, uLit, clamp(vGlow * 0.9 + (uDark > 0.5 ? vLight * 0.35 : 0.0), 0.0, 1.0));
  c = mix(c, uWarm, clamp(vNear * 1.2, 0.0, 1.0) * uHoverWarm * 0.85);
  c = mix(c, uPrimary, vMark);
  c = mix(c, uWarm, uAtlasWord * 0.85);
  float depth = gl_FragCoord.z / gl_FragCoord.w;
  c = mix(c, uBg, smoothstep(6.6, 10.0, depth) * 0.7);
  gl_FragColor = vec4(c, a);
}`;

export const pointVert = /* glsl */ `
uniform float uTime, uBook, uPage, uPointerAmt, uPx, uHoverRegion, uHoverAmt, uMarginsGlow, uDrift, uSpin, uScatter, uDarkV, uMark, uMPAmt, uRelease, uMarkOffset;
uniform vec3 uPointer, uMP;
uniform vec4 uIgnite;
uniform float uDiscovery;
uniform float uEmbedded, uAtlasAttention[5];
attribute vec3 aBrain, aNormal, aBook, aMark;
attribute float aRegion, aRand, aAO, aLine;
varying float vAlpha, vRegion, vHot, vShape, vMark, vRise, vIgnite, vStrength, vHover;
${ROT_Y}
void main() {
  float dp = distance(aBrain, uPointer);
  float f = uPointerAmt * exp(-dp * dp / 0.05);
  float ign = 0.0;
  if (aRegion < 0.5) ign = uIgnite.x;
  else if (aRegion < 1.5) ign = uIgnite.y;
  else if (aRegion < 2.5) ign = uIgnite.z;
  else if (aRegion < 3.5) ign = uIgnite.w;
  // The wave and the emergent fold address actual samples of the cortex.
  // The thin etched fibres in the companion draw share these landing sites.
  float radial=length((aBrain.xy-vec2(-.40,.14))*vec2(1.,1.18));
  float front=smoothstep(.08,.94,uIgnite.x);
  float facingSite=smoothstep(-.06,.46,aBrain.z);
  float wave=exp(-16.*abs(radial-front*.65))*front*facingSite;
  float basin=exp(-6.*radial*radial)*front*facingSite;
  vec2 delta=(aBrain.xy-vec2(.23,.49))*vec2(1.,1.24);
  float fold=exp(-5.3*dot(delta,delta))*facingSite;
  float recognition=fold*uIgnite.z;
  float emergence=fold*uDiscovery;
  vec3 b=aBrain;
  b.xy-=delta*.14*recognition;
  b+=aNormal*(f*.12+wave*.075+basin*.024+emergence*.14);
  b.y+=emergence*(.18+.09*cos(delta.x*8.));
  b+=aNormal*sin(uTime*.5+aRand*6.283)*.004*uDrift;
  ign=max(ign*.30,max(wave,basin*.55)+recognition*.42);
  vec4 wb = modelMatrix * vec4(b, 1.0);
  vec3 nW = normalize(mat3(modelMatrix) * aNormal);
  bool isBook = aRegion < 0.5;
  float tb = clamp(uBook * 1.5 - aRand * 0.5, 0.0, 1.0); tb = tb * tb * (3.0 - 2.0 * tb);
  vec3 w = wb.xyz;
  if (isBook) w = mix(w, rotY(aBook, uSpin), tb); else w += nW * tb * (0.5 + aRand * 1.6);
  w += normalize(w + vec3(0.0001)) * uScatter * (0.5 + aRand * 2.0);
  vec2 releaseDir = normalize(vec2(abs(w.x) + .28, w.y + .08));
  w += vec3(releaseDir * (7.0 + aRand * 3.0), (aRand - .5) * 1.2) * uRelease * (1.0 - uMark);
  float delay = aLine * 0.16;
  float span = max(0.001, 1.0 - delay);
  float u = clamp((uMark - delay) / span, 0.0, 1.0);
  float tm = clamp(u * 1.7 - aRand * 0.7, 0.0, 1.0); tm = tm * tm * (3.0 - 2.0 * tm);
  vec3 ctrl = vec3(mix(w.x, aMark.x, 0.35), min(w.y, aMark.y) - 0.55 - aRand * 0.35, (w.z + aMark.z) * 0.5 + 0.5);
  w = (1.0 - tm) * (1.0 - tm) * w + 2.0 * tm * (1.0 - tm) * ctrl + tm * tm * aMark;
  float rise = uDrift * fract(uTime * 0.07 + aRand);
  float drifting = step(0.975, aRand) * (1.0 - max(ign,emergence));
  w.y += rise * 0.42 * drifting * (1.0 - tm);
  vRise = rise * drifting * (1.0 - tm);
  vec2 md = aMark.xy - uMP.xy;
  float f2 = uMPAmt * tm * exp(-dot(md, md) / 0.06);
  w += vec3(md * f2 * 1.5, f2 * 0.12);
  vec4 mv = viewMatrix * vec4(w, 1.0);
  float hot = uEmbedded > 0.5 ? uAtlasAttention[int(clamp(aRegion, 0.0, 4.0))] : (abs(aRegion - uHoverRegion) < 0.5 ? uHoverAmt : 0.0);
  float light = clamp(dot(nW, normalize(vec3(-0.45, 0.75, 0.55))) * 0.5 + 0.5, 0.0, 1.0);
  float facing = dot(nW, normalize(cameraPosition - w));
  float rim = 1.0 - abs(facing);
  float shade = uDarkV > 0.5
    ? clamp(0.25 + 0.55 * light + 0.8 * aAO + 0.5 * pow(rim, 3.0), 0.0, 1.0)
    : clamp(0.2 + 0.5 * (1.0 - light) + 1.0 * aAO + 0.6 * pow(rim, 3.0), 0.0, 1.0);
  float a = mix(smoothstep(-0.3, 0.25, facing), 0.35, isBook ? tb : 0.0);
  if (!isBook) a *= 1.0 - tb;
  a *= 1.0 - uPage;
  a *= 1.0 - uScatter * 0.85;
  vHot = (mix(hot * (1.0 - tb) + f, isBook ? 0.43 : 0.0, uMarginsGlow)) * (1.0 - tm);
  vHover = hot * (1.0 - tb) * (1.0 - tm);
  vIgnite = ign * (1.0 - tm);
  vStrength = emergence * (1.0 - tm);
  vShape = 0.0;
  a *= 1.0 - uMarginsGlow * (isBook ? 0.20 : 0.62);
  vAlpha = max(a, .65*max(basin,emergence)) * mix(shade, 1.0, clamp(max(vHot, vStrength), 0.0, 1.0) * 0.6);
  vAlpha *= (1.0-uIgnite.x*.43) + wave*.7 + basin*.48;
  vAlpha = mix(vAlpha, (0.68 + 0.3 * fract(aRand * 17.3)) * (1.0 - 0.45 * clamp(f2 * 1.4, 0.0, 1.0)), tm);
  float env = smoothstep(0.0, 0.12, rise) * (1.0 - smoothstep(0.82, 1.0, rise));
  vAlpha *= mix(1.0, mix(1.0, env, drifting), uDrift * (1.0 - tm));
  vMark = tm;
  vRegion = aRegion;
  float sz = mix(1.0, 2.7, vShape) * (isBook ? 1.15 : 1.0) * (1.0 + f * 0.6 + vIgnite * 0.55 + vStrength * 0.85 + vHover * 0.30) * (aRegion > 3.5 ? 0.85 : 1.0) * (1.0 + 0.25 * tm + f2 * 0.25 * tm);
  gl_PointSize = max(1.0, uPx * sz / -mv.z);
  gl_Position = projectionMatrix * mv;
  gl_Position.y -= uMarkOffset * tm * gl_Position.w;
}`;

export const pointFrag = /* glsl */ `
uniform vec3 uInk, uMuted, uLit, uBg, uWarm, uPrimary;
uniform float uOpacity, uDark, uMarginsGlow, uEmbedded;
varying float vAlpha, vRegion, vHot, vShape, vMark, vRise, vIgnite, vStrength, vHover;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = length(q);
  float m = 1.0 - smoothstep(0.45, 1.0, r);
  if (vShape > 0.5) {
    if (vRegion < 1.5) m = 1.0 - smoothstep(0.1, 0.25, abs(r - 0.6));                                  // podcasts: ring
    else if (vRegion < 2.5) { float bx = max(abs(q.x), abs(q.y) * 1.4); m = 1.0 - smoothstep(0.1, 0.24, abs(bx - 0.62)); } // youtube: frame
    else m = max((1.0 - smoothstep(0.1, 0.22, abs(q.x))) * step(abs(q.y), 0.72), (1.0 - smoothstep(0.1, 0.22, abs(q.y))) * step(abs(q.x), 0.72)); // ideas: plus
  }
  float spike = max(vHot, vIgnite);
  float ascent = clamp(vRise * 0.22 + spike * 0.92, 0.0, 1.0);
  vec3 c = mix(uInk, uLit, ascent * 0.62);
  c = mix(c, uWarm, clamp(vHover, 0.0, 1.0) * 1.00);
  c = mix(c, uWarm, vStrength * 0.38);
  c = mix(c, uMuted, step(3.5, vRegion) * 0.5);
  c = mix(c, uPrimary, vMark);
  float base = mix(vRegion > 3.5 ? 0.75 : 0.95, 1.0, vMark);
  float a = m * vAlpha * uOpacity * base * (1.0 + max(vHot, vIgnite) * 0.35 + vStrength * 0.45 + vHover * 0.25);
  if (a < 0.01) discard;
  float depth = gl_FragCoord.z / gl_FragCoord.w;
  c = mix(c, uBg, smoothstep(6.6, 10.0, depth) * 0.7);
  gl_FragColor = vec4(c, a);
}`;

