import type { ShaderProgram } from '../types';

// Sheets typed over each other: faded rows of made-up typewriter letters, smears, ribbon colours, ruled lines and slipped bands.
// Words drawn under it are typed into the paper with a ghost beside them, so it needs a white surface beneath.
const fragmentSource = `
precision highp float;

uniform sampler2D uBackdrop;
uniform vec2 uBackdropOrigin;
uniform vec2 uBackdropScale;
uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uSeed;
uniform float uRows;
uniform float uDensity;
uniform float uLayers;
uniform float uFade;
uniform float uSmear;
uniform float uGhost;
uniform float uSlip;
uniform float uLines;
uniform float uColorMix;
uniform float uSkip;
uniform float uGrain;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

// A made-up letter: two or three strokes from a small set.
float glyph(vec2 p, float id) {
  float d = 9.0;
  float h0 = hash(vec2(id, 1.7));
  float h1 = hash(vec2(id, 5.3));
  float h2 = hash(vec2(id, 9.1));
  float tall = step(0.7, h2);
  float top = mix(0.68, 0.9, tall);
  if (h0 < 0.3) d = min(d, abs(length((p - vec2(0.5, 0.36)) * vec2(1.0, 1.15)) - 0.24));
  else if (h0 < 0.5) d = min(d, segment(p, vec2(0.28, 0.1), vec2(0.28, top)));
  else if (h0 < 0.65) d = min(d, abs(length((p - vec2(0.5, 0.36)) * vec2(1.0, 1.15)) - 0.24) + step(0.62, p.x) * step(0.3, p.y) * 0.3);
  else if (h0 < 0.8) d = min(d, segment(p, vec2(0.25, 0.1), vec2(0.75, top)));
  else d = min(d, segment(p, vec2(0.5, 0.1), vec2(0.5, top)));
  if (h1 < 0.25) d = min(d, segment(p, vec2(0.22, 0.38), vec2(0.78, 0.38)));
  else if (h1 < 0.45) d = min(d, segment(p, vec2(0.72, 0.1), vec2(0.72, 0.6)));
  else if (h1 < 0.6) d = min(d, abs(length((p - vec2(0.5, 0.42)) * vec2(1.0, 1.4)) - 0.22) + step(p.y, 0.42) * 0.3);
  else if (h1 < 0.72) d = min(d, segment(p, vec2(0.2, 0.1), vec2(0.8, 0.1)));
  if (h2 > 0.82) d = min(d, segment(p, vec2(0.2, top), vec2(0.42, top)));
  d = min(d, segment(p, vec2(0.18, 0.1), vec2(0.38, 0.1)) + step(0.4, h2) * 0.3);
  return d;
}

vec3 backdrop(vec2 uv) {
  return texture2D(uBackdrop, clamp(uBackdropOrigin + clamp(uv, 0.001, 0.999) * uBackdropScale, 0.001, 0.999)).rgb;
}

void main() {
  float time = uTime * max(uSpeed, 0.0);
  float seed = floor(uSeed) * 17.31;
  float rows = max(uRows, 4.0);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 page = vec2(vUv.x * aspect, 1.0 - vUv.y) * rows;
  float pixel = rows / max(uResolution.y, 1.0);

  float band = floor(page.y / 3.0);
  float slipped = step(1.0 - clamp(uSlip, 0.0, 1.0) * 0.5, hash(vec2(band, seed + 3.0)));
  float shift = slipped * (hash(vec2(band, seed + 4.0)) - 0.5) * 6.0;

  vec3 color = uPaper;
  float fibre = noise(vec2(vUv.x * 900.0, vUv.y * 70.0) + seed);
  float stain = noise(vUv * 3.0 + seed) * 0.6 + noise(vUv * 9.0 - seed) * 0.4;
  color *= 1.0 - 0.06 * smoothstep(0.45, 0.9, stain) - 0.03 * fibre * clamp(uGrain, 0.0, 1.0);

  float layers = clamp(floor(uLayers), 1.0, 3.0);
  for (int l = 0; l < 3; l++) {
    float layer = float(l);
    if (layer >= layers) break;
    vec2 offset = vec2(hash(vec2(layer, seed)) * 7.0, hash(vec2(seed, layer)) * 0.9);
    float scale = 1.0 + layer * 0.18;
    vec2 at = (page + vec2(shift, 0.0)) / scale + offset;
    float row = floor(at.y);
    float rowSeed = row + layer * 101.0 + seed;
    float retype = floor(time * 0.15 + hash(vec2(rowSeed, 2.0)) * 40.0);
    float typed = step(1.0 - clamp(uDensity, 0.0, 1.0), hash(vec2(rowSeed, 7.0 + retype)));
    float start = hash(vec2(rowSeed, 8.0 + retype)) * rows * aspect * 0.7;
    float run = (0.15 + hash(vec2(rowSeed, 9.0 + retype)) * 0.85) * rows * aspect;
    float column = floor(at.x / 0.6);
    float inRun = step(start, at.x) * step(at.x, start + run);
    float word = floor(column / (3.0 + floor(hash(vec2(rowSeed, 10.0)) * 5.0)));
    float space = step(0.82, hash(vec2(word, rowSeed)));
    vec2 cell = vec2(fract(at.x / 0.6), 1.0 - fract(at.y));
    float id = hash(vec2(column, rowSeed + retype));

    float smeared = step(1.0 - clamp(uSmear, 0.0, 1.0) * 0.4, hash(vec2(rowSeed, 11.0)));
    float weight = 0.045 + pixel * 0.6;
    float strike = 0.55 + 0.45 * hash(vec2(column, rowSeed + 5.0));
    float letter = (1.0 - smoothstep(weight - pixel, weight + pixel * 1.5, glyph(cell, id))) * strike;
    if (smeared > 0.5) {
      for (int s = 1; s < 4; s++) {
        float k = float(s);
        float x = at.x / 0.6 - k * 0.3;
        float again = 1.0 - smoothstep(weight - pixel, weight + pixel * 1.5, glyph(vec2(fract(x), cell.y), hash(vec2(floor(x), rowSeed + retype))));
        letter = max(letter, again * strike * (0.75 - k * 0.18));
      }
    }
    letter *= 1.0 - clamp(uSkip, 0.0, 1.0) * smoothstep(0.45, 0.75, noise(at * vec2(14.0, 9.0) + layer * 31.0));
    letter *= typed * inRun * (1.0 - space);

    float pick = hash(vec2(rowSeed, 12.0));
    vec3 ribbon = pick < 0.34 ? uColorA : (pick < 0.67 ? uColorB : uColorC);
    vec3 ink = mix(uInk, ribbon, step(1.0 - clamp(uColorMix, 0.0, 1.0) * 0.6, hash(vec2(rowSeed, 13.0))));
    float faint = mix(1.0, 0.28, layer / max(layers - 1.0, 1.0) * clamp(uFade, 0.0, 1.0));
    color = mix(color, color * ink, letter * faint);

    float ruled = step(1.0 - clamp(uLines, 0.0, 1.0) * 0.25, hash(vec2(rowSeed, 14.0)));
    float dash = step(0.25, noise(vec2(at.x * 1.5, rowSeed)));
    float line = ruled * dash * (1.0 - smoothstep(pixel * 0.6, pixel * 1.8, abs(fract(at.y) - 0.92)));
    color = mix(color, color * ribbon, line * faint * 0.85);
  }

  vec2 shiftUv = vec2(shift / max(rows * aspect, 1.0), 0.0);
  vec3 words = backdrop(vUv - shiftUv);
  vec3 ghost = backdrop(vUv - shiftUv - vec2(0.006, 0.004) * (1.0 + clamp(uGhost, 0.0, 1.0) * 2.0));
  float dry = 1.0 - clamp(uSkip, 0.0, 1.0) * 0.6 * smoothstep(0.5, 0.8, noise(page * vec2(12.0, 8.0) + 77.0));
  color *= mix(vec3(1.0), words, dry);
  color *= mix(vec3(1.0), ghost, clamp(uGhost, 0.0, 1.0) * 0.45);

  color = mix(uPaper, color, clamp(uIntensity, 0.0, 1.0));
  color += (hash(vUv * uResolution + seed) - 0.5) * max(uGrain, 0.0) * 0.12;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export const typewriterLayersProgram: ShaderProgram = {
  name: 'typewriterLayers',
  fragmentSource,
  usesBackdrop: true,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    seed: 1,
    rows: 30,
    density: 0.55,
    layers: 3,
    fade: 0.8,
    smear: 0.5,
    ghost: 0.6,
    slip: 0.4,
    lines: 0.5,
    colorMix: 0.5,
    skip: 0.5,
    grain: 0.5,
    paper: '#ebe6dc',
    ink: '#1a1a1a',
    colorA: '#f26a1b',
    colorB: '#6b3fd4',
    colorC: '#3a5bd9',
  },
};
