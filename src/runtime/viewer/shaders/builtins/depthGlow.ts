import type { ShaderProgram } from '../types';

// Lies over a figure on a plain ground and turns it into a soft body of light: what differs from the ground is the figure, its
// thickness is how much of the figure lies around each point, so it swells like a cushion from its outline. The thickness is
// coloured from far to near, lit along its slope, warmed in its core and blurred at its edge like wet paint.
const fragmentSource = `
precision highp float;

uniform sampler2D uBackdrop;
uniform vec2 uBackdropOrigin;
uniform vec2 uBackdropScale;
uniform vec2 uResolution;
uniform float uTime;
uniform float uSpeed;
uniform float uIntensity;
uniform float uReach;
uniform float uTolerance;
uniform float uEdge;
uniform float uRelief;
uniform float uLightAngle;
uniform float uCore;
uniform float uCoreSize;
uniform float uGrain;
uniform vec3 uGround;
uniform vec3 uBackground;
uniform vec3 uFar;
uniform vec3 uMid;
uniform vec3 uNear;
uniform vec3 uCoreColor;
varying vec2 vUv;

const int SAMPLES = 96;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 backdrop(vec2 uv) {
  return texture2D(uBackdrop, clamp(uBackdropOrigin + clamp(uv, 0.001, 0.999) * uBackdropScale, 0.001, 0.999)).rgb;
}

float figure(vec2 uv) {
  float away = distance(backdrop(uv), uGround);
  return smoothstep(uTolerance, uTolerance + 0.12, away);
}

vec3 ramp(float depth) {
  return depth < 0.5 ? mix(uFar, uMid, depth * 2.0) : mix(uMid, uNear, depth * 2.0 - 1.0);
}

void main() {
  float time = uTime * max(uSpeed, 0.0);
  vec2 aspect = vec2(uResolution.y / max(uResolution.x, 1.0), 1.0);
  float reach = max(uReach, 0.005);

  // Points on a spiral around this one, dense near it and sparse further out: the near ones give the outline, the more of them the softer it is, all of them
  // together how deep the point lies in the figure, and on which side the figure lies is the slope of the body. The spiral
  // turns by another angle at every pixel, so its pattern dissolves into grain.
  float jitter = hash(vUv * uResolution) * 6.2831853;
  float held = 0.0;
  float outline = 0.0;
  float counted = 0.0;
  float soft = 0.1 + clamp(uEdge, 0.0, 1.0) * 0.9;
  vec2 slope = vec2(0.0);
  for (int index = 0; index < SAMPLES; index++) {
    float along = (float(index) + 0.5) / float(SAMPLES);
    float turn = jitter + float(index) * 2.3999632;
    vec2 offset = vec2(cos(turn), sin(turn));
    float inside = figure(vUv + offset * reach * along * along * aspect);
    held += inside;
    slope += inside * offset * along;
    if (along < soft) {
      outline += inside;
      counted += 1.0;
    }
  }
  held /= float(SAMPLES);
  outline /= max(counted, 1.0);
  slope /= float(SAMPLES);

  float body = smoothstep(0.5 - 0.35 * clamp(uEdge, 0.0, 1.0), 0.6, outline);
  float depth = pow(clamp((held - 0.45) / 0.55, 0.0, 1.0), 0.7);
  vec3 color = ramp(depth);

  float angle = radians(uLightAngle);
  vec3 normal = normalize(vec3(-slope * max(uRelief, 0.0) * 9.0, 1.0));
  float light = dot(normal, normalize(vec3(cos(angle), -sin(angle), 1.2)));
  color *= mix(1.0, 0.55 + 0.6 * light, clamp(uRelief, 0.0, 1.0));

  float core = exp(-pow((1.0 - depth) / max(uCoreSize, 0.02), 2.0));
  color = mix(color, uCoreColor, core * clamp(uCore, 0.0, 1.0) * (0.92 + 0.08 * sin(time * 0.8)));

  color = mix(uBackground, color, body);
  color = mix(backdrop(vUv), color, clamp(uIntensity, 0.0, 1.0));
  color += (hash(vUv * uResolution + floor(time * 12.0)) - 0.5) * max(uGrain, 0.0) * 0.1;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export const depthGlowProgram: ShaderProgram = {
  name: 'depthGlow',
  fragmentSource,
  usesBackdrop: true,
  defaultParameters: {
    speed: 1,
    intensity: 1,
    reach: 0.3,
    tolerance: 0.08,
    edge: 0.6,
    relief: 0.5,
    lightAngle: 120,
    core: 0,
    coreSize: 0.3,
    grain: 0.15,
    ground: '#ffffff',
    background: '#f4f7f5',
    far: '#bfe6d2',
    mid: '#5fbf91',
    near: '#2a7a5a',
    coreColor: '#ffd27a',
  },
};
