import type { ShaderProgram } from '../types';

// Wind, as long faint streaks that rush across and swell and fade with the gusts.
// The surface is clear between them, so it lies over what is drawn under it.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uDensity;
uniform float uLength;
uniform float uGust;
uniform float uAngle;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  return mix(hash(vec2(i, 1.0)), hash(vec2(i + 1.0, 1.0)), f * f * (3.0 - 2.0 * f));
}

// One streak per cell of a row at most; it bends a little with the row, thins at both ends and glows at its middle.
float streaks(vec2 r, float depth, float time) {
  float near = 1.0 - depth;
  float row = mix(14.0, 8.0, depth);
  float bend = sin(r.x * 0.012 + time * 0.8 + depth * 3.0) * 3.0;
  float y = (r.y + bend) / row;
  float lane = floor(y);
  float across = abs(fract(y) - 0.5) * row;
  float reach = max(uLength, 8.0) * mix(0.5, 1.0, near);
  float rush = (420.0 + 300.0 * hash(vec2(lane, depth))) * mix(0.5, 1.0, near);
  float period = reach * (2.0 + 3.0 * hash(vec2(lane + 4.0, depth)));
  float x = r.x - time * rush + hash(vec2(lane, 7.0 + depth)) * period;
  float cell = floor(x / period);
  float along = mod(x, period) / reach;
  float present = step(1.0 - clamp(uDensity, 0.0, 1.0) * mix(0.5, 0.9, near), hash(vec2(lane, cell + depth * 13.0)));
  float shape = step(0.0, along) * step(along, 1.0) * sin(clamp(along, 0.0, 1.0) * 3.14159);
  float body = 1.0 - smoothstep(0.3, 1.2, across);
  return present * shape * body * mix(0.4, 1.0, near);
}

void main() {
  vec2 px = vUv * uResolution;
  float a = radians(uAngle);
  vec2 r = vec2(cos(a) * px.x + sin(a) * px.y, -sin(a) * px.x + cos(a) * px.y);
  float time = uTime * max(uSpeed, 0.0);
  float wind = 0.0;
  for (int i = 0; i < 3; i++) {
    float depth = float(i) / 2.0;
    wind = max(wind, streaks(r + float(i) * 23.1, depth, time));
  }
  // The gusts: the wind swells and fades over time and from place to place.
  float gust = mix(1.0, 0.25 + 1.1 * noise(time * 0.7 + r.x * 0.004), clamp(uGust, 0.0, 1.0));
  float alpha = clamp(wind * gust * uStrength, 0.0, 1.0);
  gl_FragColor = vec4(uColor * alpha, alpha);
}
`;

export const windProgram: ShaderProgram = {
  name: 'wind',
  fragmentSource,
  defaultParameters: {
    color: '#e6f2ff',
    density: 0.35,
    length: 120,
    gust: 0.6,
    angle: 0,
    speed: 1,
    strength: 0.45,
  },
};
