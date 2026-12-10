import type { ShaderProgram } from '../types';

// Heat as soft layers over a deep ground: a wide body, a core in its lower half and a white-hot middle.
// Cold it is small and blue-white, hot it is large in orange and yellow; the core climbs and the air shimmers with the heat.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uHeat;
uniform float uCenterX;
uniform float uCenterY;
uniform float uSize;
uniform float uShimmer;
uniform float uGrain;
uniform vec3 uColor;
uniform vec3 uWarm;
uniform vec3 uHot;
uniform vec3 uCore;
uniform vec3 uColdColor;
uniform vec3 uColdWarm;
uniform vec3 uColdHot;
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

float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.3 + noise(p * 4.1 + 3.7) * 0.15;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((vUv.x - uCenterX) * aspect, vUv.y - uCenterY) / max(uSize, 0.05);
  float heat = clamp(uHeat, 0.0, 1.0);
  float time = uTime * max(uSpeed, 0.0);

  // The air rises and bends the light, stronger above the core and with more heat.
  vec2 rise = vec2(0.0, -time * 0.55);
  vec2 bend = vec2(fbm(p * 2.4 + rise), fbm(p * 2.4 + rise + vec2(5.2, 3.1))) - 0.5;
  float above = 0.6 + 0.4 * smoothstep(-0.3, 0.4, p.y);
  vec2 q = p + bend * (0.05 + 0.16 * heat) * above * max(uShimmer, 0.0);
  float breath = 1.0 + 0.025 * sin(time * 1.2) * (0.5 + heat);

  float bodyRadius = mix(0.14, 0.48, heat) * breath;
  float body = 1.0 - smoothstep(bodyRadius * 0.3, bodyRadius * 1.4, length(q * vec2(1.0, 1.06)));

  // The core is two lobes that drift a little apart and together, melted into one form without a seam.
  vec2 coreAt = vec2(0.0, mix(-0.1, -0.08, heat));
  float coreRadius = mix(0.05, 0.27, heat) * breath;
  vec2 d = (q - coreAt) * vec2(0.82, 1.2);
  float sway = coreRadius * (0.32 + 0.08 * sin(time * 0.8));
  float left = length(d - vec2(sway, 0.02 * sin(time)));
  float right = length(d + vec2(sway, 0.02 * cos(time * 0.9)));
  float melt = coreRadius * 0.9;
  float h = clamp(0.5 + 0.5 * (right - left) / melt, 0.0, 1.0);
  float lobes = mix(right, left, h) - melt * h * (1.0 - h);
  float core = 1.0 - smoothstep(coreRadius * 0.15, coreRadius * 1.35, lobes);
  float middle = 1.0 - smoothstep(0.0, coreRadius * 0.75, length(d));

  float warmth = smoothstep(0.05, 0.5, heat);
  vec3 ground = mix(uColdColor, uColor, warmth);
  vec3 warm = mix(uColdWarm, uWarm, warmth);
  vec3 hot = mix(uColdHot, uHot, warmth);
  vec3 color = ground + warm * 0.14 * exp(-dot(q, q) * 1.6) * (0.4 + heat);
  color = mix(color, warm, body * mix(0.7, 1.0, heat));
  color = mix(color, hot, core * mix(0.75, 1.0, heat));
  color = mix(color, uCore, middle * (0.25 + 0.5 * heat * heat));
  color = mix(ground, color, clamp(uIntensity, 0.0, 1.5));

  // Grain keeps the long falloff free of steps.
  color += (hash(gl_FragCoord.xy + floor(time * 24.0)) - 0.5) * max(uGrain, 0.0) * 0.08;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export const heatGlowProgram: ShaderProgram = {
  name: 'heatGlow',
  fragmentSource,
  defaultParameters: {
    speed: 0.6,
    intensity: 1,
    heat: 0.6,
    centerX: 0.5,
    centerY: 0.58,
    size: 1,
    shimmer: 1,
    grain: 0.25,
    color: '#260800',
    warm: '#e8420e',
    hot: '#ffd84a',
    core: '#fff6d6',
    coldColor: '#060d1c',
    coldWarm: '#3f7fe8',
    coldHot: '#e4f2ff',
  },
};
