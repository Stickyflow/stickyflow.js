import type { ShaderProgram } from '../types';

// A grid of circles, sharp in the middle and ever more out of focus toward the edge, their blur dissolved into grain.
// As progress runs from 0 to 1 the sharp middle grows outward until every circle is in focus; columns and rows set how many there are.
// Unrest lets the circles out of focus drift and tremble, the more the further they are out of focus.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uProgress;
uniform float uColumns;
uniform float uRows;
uniform float uRadius;
uniform float uBlur;
uniform float uGrain;
uniform float uUnrest;
uniform vec3 uColor;
uniform vec3 uDot;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float columns = max(floor(uColumns), 1.0);
  float rows = max(floor(uRows), 1.0);
  vec2 grid = vec2(vUv.x * columns, (1.0 - vUv.y) * rows);
  vec2 cell = floor(grid);
  vec2 cellPx = uResolution / vec2(columns, rows);
  float unit = min(cellPx.x, cellPx.y);
  vec2 local = (fract(grid) - 0.5) * cellPx / unit;
  float time = uTime * max(uSpeed, 0.0);

  vec2 fromMiddle = cell + 0.5 - vec2(columns, rows) * 0.5;
  float far = max(length(vec2(columns, rows) * 0.5 - 0.5), 0.5);
  float reach = clamp(uProgress, 0.0, 1.0) * (far + 0.5);
  float focus = 1.0 - smoothstep(reach, reach + far * 0.8, length(fromMiddle));
  float sharp = 1.2 / unit;
  float blur = mix(max(uBlur, sharp), sharp, focus);

  // A circle out of focus lets its light slip to one side, and the side turns slowly.
  float turn = hash(cell + 3.1) * 6.2832 + time * 0.35;
  vec2 slip = vec2(cos(turn), sin(turn)) * blur * 0.3;
  float unrest = max(uUnrest, 0.0) * (1.0 - focus);
  float seed = hash(cell + 7.7) * 6.2832;
  vec2 drift = vec2(sin(time * 1.7 + seed), cos(time * 1.3 + seed * 1.6)) * 0.05;
  vec2 tremble = vec2(sin(time * 9.0 + seed * 3.0), sin(time * 11.0 + seed * 2.0)) * 0.012;
  float d = length(local - slip - (drift + tremble) * unrest);
  float radius = clamp(uRadius * (1.0 + 0.08 * unrest * sin(time * 2.6 + seed)), 0.05, 0.5);
  float value = 1.0 - smoothstep(radius - blur * 0.35, radius + blur, d);

  float g = 0.12 + 0.76 * hash(gl_FragCoord.xy);
  float stipple = smoothstep(g - 0.12, g + 0.12, value);
  float amount = clamp(uGrain, 0.0, 1.0) * (1.0 - focus * 0.85);
  float light = mix(value, stipple, amount) * max(uIntensity, 0.0);

  gl_FragColor = vec4(clamp(mix(uColor, uDot, clamp(light, 0.0, 1.0)), 0.0, 1.0), 1.0);
}
`;

export const focusGridProgram: ShaderProgram = {
  name: 'focusGrid',
  fragmentSource,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    progress: 0,
    columns: 3,
    rows: 3,
    radius: 0.32,
    blur: 0.16,
    grain: 1,
    unrest: 0,
    color: '#1a1a1a',
    dot: '#f4f4f2',
  },
};
