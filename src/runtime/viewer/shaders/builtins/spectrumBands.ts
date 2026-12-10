import type { ShaderProgram } from '../types';

// A sound spectrum as fine vertical lines that open up and down from a middle line, dissolving into a raster toward their ends.
// It plays like a song at bpm, or at beat when that counts the beats: a kick on every beat on the left, a snare on two and four in the middle,
// hats in eighths on the right, each jumping up and falling back. Level sets the height, bass and treble weigh the ends.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uLines;
uniform float uWidth;
uniform float uLevel;
uniform float uBeat;
uniform float uBpm;
uniform float uBass;
uniform float uTreble;
uniform float uRaster;
uniform vec3 uColor;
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
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  float lines = max(floor(uLines), 8.0);
  float time = uTime * max(uSpeed, 0.0);
  float column = floor(vUv.x * lines);
  float x = (column + 0.5) / lines;
  float y = vUv.y - 0.5;

  float level = clamp(uLevel, 0.0, 1.0);
  float count = uBeat > 0.0 ? uBeat : time * max(uBpm, 1.0) / 60.0;
  float phase = fract(count);
  float kick = exp(-phase * 7.0);
  float snare = mod(floor(count), 2.0) * exp(-phase * 9.0);
  float hat = exp(-fract(count * 2.0) * 14.0) * (0.6 + 0.4 * hash(vec2(floor(count * 2.0), 3.0)));
  float low = exp(-pow((x - 0.12) / 0.17, 2.0));
  float mid = exp(-pow((x - 0.45) / 0.16, 2.0));
  float high = smoothstep(0.55, 0.9, x);
  float melody = noise(vec2(x * 5.0, count * 0.25));
  float energy = 0.2 + 0.25 * melody + clamp(uBass, 0.0, 2.0) * low * kick * 1.5 + mid * snare * 1.1 + clamp(uTreble, 0.0, 2.0) * high * hat * 0.9;
  float step16 = floor(count * 4.0);
  float jitter = mix(0.72, 1.0, hash(vec2(column, step16))) * (0.88 + 0.12 * exp(-fract(count * 4.0) * 4.0));
  float shape = 0.35 + 0.65 * smoothstep(0.0, 0.85, x);
  float reach = max(0.02, 0.95 * (0.2 + 0.8 * level) * shape * energy * jitter);

  float spread = abs(y) / reach;
  float solid = 1.0 - smoothstep(0.2, 0.7, spread);
  float fade = exp(-pow(spread, 2.0) * 1.1);
  float row = floor(vUv.y * uResolution.y / max(uRaster, 1.0));
  float speck = step(hash(vec2(column, row) + step16 * 0.37), fade);
  float on = max(solid, mix(fade * 0.55, 1.0, speck) * fade * 1.4);

  float across = abs(fract(vUv.x * lines) - 0.5) * 2.0;
  float stroke = 1.0 - smoothstep(clamp(uWidth, 0.05, 1.0) - 0.15, clamp(uWidth, 0.05, 1.0) + 0.05, across);

  // Where two colours meet, their lines interleave instead of mixing into a muddy tone.
  float pick = x + (hash(vec2(column, 11.0)) - 0.5) * 0.22;
  vec3 ink = pick < 0.4 ? uColorA : (pick < 0.62 ? uColorB : uColorC);
  float amount = clamp(on * stroke * max(uIntensity, 0.0), 0.0, 1.0);
  gl_FragColor = vec4(mix(uColor, ink, amount), 1.0);
}
`;

export const spectrumBandsProgram: ShaderProgram = {
  name: 'spectrumBands',
  fragmentSource,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    lines: 90,
    width: 0.5,
    level: 0.6,
    beat: 0,
    bpm: 120,
    bass: 1,
    treble: 1,
    raster: 3,
    color: '#ffffff',
    colorA: '#f2b705',
    colorB: '#3446ff',
    colorC: '#ff3b30',
  },
};
