import type { ShaderProgram } from '../types';

// A soft field of colour smeared sideways like a weak analogue signal, with thin bright scan lines, a slanted raster of dots that fades out and a dark edge.
// glitch shifts bands of rows to the side and pulls the colours apart; at 0 the picture only drifts. tears bites dark jags into the top and bottom.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uSmear;
uniform float uGlitch;
uniform float uLines;
uniform float uDots;
uniform float uEdge;
uniform float uGrain;
uniform float uBands;
uniform float uShift;
uniform float uSplit;
uniform float uDotSize;
uniform float uDotSpacing;
uniform float uDotsSpread;
uniform float uDotsX;
uniform float uDotsY;
uniform float uScan;
uniform float uLineWidth;
uniform float uEdgeWidth;
uniform float uJagged;
uniform float uTears;
uniform float uTearDepth;
uniform float uTearDetail;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uDark;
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

vec3 field(vec2 p, float time) {
  float a = noise(p * vec2(1.6, 2.2) + vec2(time * 0.08, -time * 0.05));
  float b = noise(p * vec2(2.4, 3.1) + vec2(-time * 0.06, time * 0.07) + 4.3);
  vec3 color = mix(uColorA, uColorB, smoothstep(0.15, 0.75, p.x * 0.7 + a * 0.6));
  color = mix(color, uColorC, smoothstep(0.55, 0.95, (1.0 - p.y) * 0.6 + p.x * 0.3 + b * 0.35));
  return color;
}

void main() {
  vec2 uv = vUv;
  float time = uTime * max(uSpeed, 0.0);
  float glitch = clamp(uGlitch, 0.0, 1.0);

  // Bands of rows jump sideways for a moment, more of them and further with more glitch.
  float band = floor(uv.y * max(uBands, 1.0));
  float tick = floor(time * (3.0 + 9.0 * glitch));
  float jump = step(1.0 - 0.6 * glitch, hash(vec2(band, tick))) * (hash(vec2(band + 7.0, tick)) - 0.5) * uShift * glitch;
  uv.x += jump;

  // Every thin row is drawn from a field stretched far to the side, so the colour runs out in streaks.
  float row = floor(uv.y * uResolution.y / 2.0);
  float stretch = mix(1.0, 0.08, clamp(uSmear, 0.0, 1.0));
  float drift = (noise(vec2(row * 0.07, time * 0.4)) - 0.5) * 0.35 * uSmear;
  vec2 p = vec2(uv.x * stretch + drift + (1.0 - stretch) * 0.5, uv.y);
  float split = (0.004 + 0.02 * glitch) * max(uSplit, 0.0) * (0.5 + noise(vec2(row * 0.2, time)));
  vec3 color = vec3(field(p + vec2(split, 0.0), time).r, field(p, time).g, field(p - vec2(split, 0.0), time).b);

  // A slanted raster of light dots in the upper left that fades out toward the middle.
  vec2 px = vUv * uResolution;
  vec2 r = mat2(0.87, -0.5, 0.5, 0.87) * px / max(uDotSpacing, 2.0);
  float radius = clamp(uDotSize, 0.02, 0.7);
  float soft = 1.5 / max(uDotSpacing, 2.0);
  float dotShape = 1.0 - smoothstep(radius - soft, radius + soft, length(fract(r) - 0.5));
  float corner = exp(-pow(length((vUv - vec2(uDotsX, uDotsY)) * vec2(1.4, 1.0)) / max(uDotsSpread, 0.01), 2.0));
  color = mix(color, vec3(1.0), dotShape * corner * clamp(uDots, 0.0, 1.0) * 0.6);

  // Fine scan lines over everything, and a few bright ones that drift slowly.
  color *= 1.0 - max(uScan, 0.0) + max(uScan, 0.0) * sin(px.y * 3.14159);
  float count = max(floor(uLines), 0.0);
  for (int i = 0; i < 6; i++) {
    if (float(i) >= count) break;
    float at = fract(hash(vec2(float(i), 2.0)) + time * 0.01 * (hash(vec2(float(i), 5.0)) - 0.5));
    color += vec3(1.0, 0.97, 0.95) * exp(-pow((vUv.y - at) * uResolution.y / max(uLineWidth, 0.3), 2.0)) * 0.7;
  }

  // The right edge sinks into the dark, torn a little by the rows.
  float torn = (noise(vec2(row * 0.15, time * 0.6)) - 0.5) * uJagged;
  color = mix(color, uDark, smoothstep(1.0 - max(uEdgeWidth, 0.01), 1.0, vUv.x + torn) * clamp(uEdge, 0.0, 1.0));

  // Dark jags from the top and the bottom: blocks of columns of their own depth, flickering with the glitch.
  float tears = clamp(uTears, 0.0, 1.0);
  if (tears > 0.0) {
    float detail = max(uTearDetail, 2.0);
    float flicker = floor(time * (1.0 + 6.0 * glitch));
    float aa = 1.0 / uResolution.y;
    for (int side = 0; side < 2; side++) {
      float s = float(side);
      float column = floor(vUv.x * detail + hash(vec2(s, flicker)) * 3.0);
      float on = step(1.0 - tears, hash(vec2(column, s * 31.0 + flicker)));
      float depth = on * uTearDepth * (0.25 + 0.75 * hash(vec2(column + 3.0, s * 17.0 + flicker)));
      depth += tears * uTearDepth * 0.15 * noise(vec2(vUv.x * detail * 0.5, s * 9.0 + time * 0.3));
      float y = side == 0 ? 1.0 - vUv.y : vUv.y;
      color = mix(color, uDark, 1.0 - smoothstep(depth - aa, depth + aa, y));
    }
  }

  color = mix(uDark, color, clamp(uIntensity, 0.0, 1.5));
  color += (hash(px + floor(time * 20.0)) - 0.5) * max(uGrain, 0.0) * 0.12;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export const signalSmearProgram: ShaderProgram = {
  name: 'signalSmear',
  fragmentSource,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    smear: 0.8,
    glitch: 0.1,
    lines: 2,
    dots: 0.6,
    edge: 0.8,
    grain: 0.35,
    bands: 24,
    shift: 0.25,
    split: 1,
    dotSize: 0.21,
    dotSpacing: 9,
    dotsSpread: 0.35,
    dotsX: 0.12,
    dotsY: 0.78,
    scan: 0.07,
    lineWidth: 0.9,
    edgeWidth: 0.28,
    jagged: 0.12,
    tears: 0,
    tearDepth: 0.12,
    tearDetail: 40,
    colorA: '#5fcfd2',
    colorB: '#e9a2bf',
    colorC: '#ff6a3a',
    dark: '#140b12',
  },
};
