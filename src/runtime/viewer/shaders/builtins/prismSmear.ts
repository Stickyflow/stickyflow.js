import type { ShaderProgram } from '../types';

// Lies over a poster and smears what is drawn under it, type above all: sharp up to focus, then ever longer streaks along angle,
// their colour pulled apart into fringes, the side washed out to paper, a blurred band of spectrum standing in it and grain over all.
const fragmentSource = `
precision highp float;

uniform sampler2D uBackdrop;
uniform vec2 uBackdropOrigin;
uniform vec2 uBackdropScale;
uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uAngle;
uniform float uLength;
uniform float uFocus;
uniform float uSplit;
uniform float uWash;
uniform float uSpectrum;
uniform float uSpectrumX;
uniform float uSpectrumY;
uniform float uSpectrumWidth;
uniform float uSpectrumAngle;
uniform float uGrain;
uniform vec3 uPaper;
uniform vec3 uFringeA;
uniform vec3 uFringeB;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 hue(float h) {
  return clamp(abs(fract(h + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

vec3 backdrop(vec2 uv) {
  return texture2D(uBackdrop, clamp(uBackdropOrigin + clamp(uv, 0.001, 0.999) * uBackdropScale, 0.001, 0.999)).rgb;
}

void main() {
  float time = uTime * max(uSpeed, 0.0);
  float a = radians(uAngle);
  vec2 dir = vec2(cos(a), sin(a));
  vec2 across = vec2(-dir.y, dir.x);
  float along = dot(vUv - 0.5, dir) + 0.5;
  float breath = 1.0 + 0.08 * sin(time * 0.6);

  // The streak grows from nothing at focus to its full length at the far side.
  float reach = max(uLength, 0.0) * smoothstep(uFocus, 1.0, along) * breath;
  float split = max(uSplit, 0.0) * (0.25 + 0.75 * smoothstep(uFocus - 0.2, 1.0, along));
  vec2 aspect = vec2(1.0, uResolution.x / max(uResolution.y, 1.0));

  vec3 sum = vec3(0.0);
  float weights = 0.0;
  for (int i = 0; i < 28; i++) {
    float t = float(i) / 27.0;
    float w = 1.0 - 0.7 * t;
    vec2 at = vUv - dir * aspect * reach * t;
    float r = backdrop(at - dir * aspect * split).r;
    float g = backdrop(at).g;
    float b = backdrop(at + dir * aspect * split).b;
    sum += vec3(r, g, b) * w;
    weights += w;
  }
  vec3 color = sum / weights;

  // Where the colour channels disagree, the fringes take their own tones.
  vec3 sharp = backdrop(vUv);
  float warm = clamp(color.r - color.b, 0.0, 1.0);
  float cool = clamp(color.b - color.r, 0.0, 1.0);
  color = mix(color, uFringeA, cool * 0.8);
  color = mix(color, uFringeB, warm * 0.8);
  color = mix(sharp, color, smoothstep(uFocus - 0.15, uFocus + 0.1, along));

  color = mix(color, uPaper, smoothstep(uFocus + 0.15, 1.05, along) * clamp(uWash, 0.0, 1.0));

  // A soft band of spectrum stands in the picture, upright or turned about its middle at spectrumX and spectrumY, its colours sliding slowly.
  float wide = uResolution.x / max(uResolution.y, 1.0);
  float turn = radians(uSpectrumAngle);
  vec2 from = vec2((vUv.x - uSpectrumX) * wide, vUv.y - uSpectrumY);
  float side = dot(from, vec2(cos(turn), -sin(turn))) / wide;
  float up = dot(from, vec2(sin(turn), cos(turn))) + 0.5;
  float band = exp(-pow(side / max(uSpectrumWidth, 0.01), 2.0));
  float flicker = 0.92 + 0.08 * sin(up * 40.0 + time * 2.0);
  vec3 rainbow = mix(hue(0.9 - up * 0.75 + time * 0.02), vec3(1.0), 0.18);
  float glow = exp(-pow((side + uSpectrumWidth * 1.6) / max(uSpectrumWidth * 2.2, 0.01), 2.0));
  color = mix(color, vec3(1.0), glow * clamp(uSpectrum, 0.0, 1.0) * 0.6);
  color = mix(color, rainbow, band * flicker * clamp(uSpectrum, 0.0, 1.0) * 0.85);

  color = mix(sharp, color, clamp(uIntensity, 0.0, 1.0));
  color += (hash(vUv * uResolution + floor(time * 18.0)) - 0.5) * max(uGrain, 0.0) * 0.14;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export const prismSmearProgram: ShaderProgram = {
  name: 'prismSmear',
  fragmentSource,
  usesBackdrop: true,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    angle: 0,
    length: 0.35,
    focus: 0.3,
    split: 0.012,
    wash: 0.85,
    spectrum: 0.9,
    spectrumX: 0.93,
    spectrumY: 0.5,
    spectrumWidth: 0.07,
    spectrumAngle: 0,
    grain: 0.3,
    paper: '#f3f5f7',
    fringeA: '#2a6bff',
    fringeB: '#ff7a1a',
  },
};
