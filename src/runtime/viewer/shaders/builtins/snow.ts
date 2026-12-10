import type { ShaderProgram } from '../types';

// Snow, as soft round flakes that sink slowly and sway from side to side, the near ones larger and brighter than the far ones.
// The surface is clear between them, so it lies over what is drawn under it.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uDensity;
uniform float uSize;
uniform float uDrift;
uniform float uDepth;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// One flake per cell at most, of its own size, place and sway.
float flakes(vec2 px, float depth, float time, float salt) {
  float near = 1.0 - depth;
  float cell = mix(34.0, 16.0, depth);
  vec2 p = px / cell;
  p.y += time * mix(0.35, 0.9, near);
  vec2 id = floor(p) + salt;
  vec2 f = fract(p);
  float sway = sin(time * (0.6 + hash(id + 5.0)) + hash(id) * 6.2831) * 0.28 * clamp(uDrift, 0.0, 2.0);
  vec2 center = vec2(0.25 + 0.5 * hash(id + 7.0) + sway, 0.25 + 0.5 * hash(id + 13.0));
  float radius = max(uSize, 0.3) * mix(0.55, 1.25, near) * (0.7 + 0.6 * hash(id + 3.0)) / cell;
  float d = length(f - center);
  float flake = 1.0 - smoothstep(radius * 0.35, radius, d);
  float present = step(1.0 - clamp(uDensity, 0.0, 1.0), hash(id + 21.0));
  return flake * present * mix(0.4, 1.0, near);
}

void main() {
  vec2 px = vUv * uResolution;
  float time = uTime * max(uSpeed, 0.0);
  float layers = clamp(uDepth, 1.0, 4.0);
  float snow = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= layers) break;
    float depth = float(i) / max(layers - 1.0, 1.0);
    snow = max(snow, flakes(px, depth, time, float(i) * 41.3));
  }
  float alpha = clamp(snow * uStrength, 0.0, 1.0);
  gl_FragColor = vec4(uColor * alpha, alpha);
}
`;

export const snowProgram: ShaderProgram = {
  name: 'snow',
  fragmentSource,
  defaultParameters: {
    color: '#ffffff',
    density: 0.5,
    size: 2.5,
    drift: 0.6,
    depth: 3,
    speed: 0.4,
    strength: 0.85,
  },
};
