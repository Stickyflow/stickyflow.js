import type { ShaderProgram } from '../types';

// Rain, as thin bright streaks that fall at a slant in three depths, the near ones longer and quicker than the far ones.
// The surface is clear between them, so it lies over what is drawn under it.
const fragmentSource = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uDensity;
uniform float uLength;
uniform float uAngle;
uniform float uWidth;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// One drop per cell of a column at most; along says how far down its streak the pixel lies.
float drops(vec2 r, float depth, float time) {
  float near = 1.0 - depth;
  float column = mix(9.0, 5.0, depth);
  float x = r.x / column;
  float lane = floor(x);
  float across = abs(fract(x) - 0.5) * column;
  float reach = max(uLength, 2.0) * mix(0.45, 1.0, near);
  float fall = (380.0 + 260.0 * hash(vec2(lane, depth))) * mix(0.55, 1.0, near);
  float period = reach * (2.5 + 3.0 * hash(vec2(lane + 9.0, depth)));
  float y = r.y + time * fall + hash(vec2(lane, 3.0 + depth)) * period;
  float cell = floor(y / period);
  float along = mod(y, period);
  float present = step(1.0 - clamp(uDensity, 0.0, 1.0) * mix(0.55, 0.9, near), hash(vec2(lane, cell + depth * 17.0)));
  float width = max(uWidth, 0.2) * mix(0.6, 1.0, near);
  float body = 1.0 - smoothstep(width * 0.5, width * 0.5 + 0.8, across);
  float tail = smoothstep(reach, 0.0, along) * step(0.0, along);
  return present * body * tail * mix(0.45, 1.0, near);
}

void main() {
  vec2 px = vUv * uResolution;
  float a = radians(uAngle);
  vec2 r = vec2(cos(a) * px.x - sin(a) * px.y, sin(a) * px.x + cos(a) * px.y);
  float time = uTime * max(uSpeed, 0.0);
  float rain = 0.0;
  for (int i = 0; i < 3; i++) {
    float depth = float(i) / 2.0;
    rain = max(rain, drops(r + float(i) * 31.7, depth, time));
  }
  float alpha = clamp(rain * uStrength, 0.0, 1.0);
  gl_FragColor = vec4(uColor * alpha, alpha);
}
`;

export const rainProgram: ShaderProgram = {
  name: 'rain',
  fragmentSource,
  defaultParameters: {
    color: '#cfe3ff',
    density: 0.5,
    length: 18,
    angle: 12,
    width: 1,
    speed: 1,
    strength: 0.6,
  },
};
