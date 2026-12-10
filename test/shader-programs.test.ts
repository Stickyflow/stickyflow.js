import { describe, expect, it } from 'vitest';
import { registerShaderProgram } from '../src/runtime/viewer';
import { shaderProgram } from '../src/runtime/viewer/shaders/programs';

describe('shader programs', () => {
  it('ships every built-in shader program', () => {
    expect(shaderProgram('orb')?.fragmentSource).toContain('void main()');
    expect(shaderProgram('vortex')?.fragmentSource).toContain('uTwist');
    expect(shaderProgram('waves')?.fragmentSource).toContain('uAmplitude');
    expect(shaderProgram('waves')?.defaultParameters).toMatchObject({ layers: 5, tilt: -12 });
    expect(shaderProgram('vortex')?.defaultParameters).toMatchObject({ rings: 12, twist: 0.6 });
    expect(shaderProgram('halo')?.fragmentSource).toContain('uThickness');
    expect(shaderProgram('halo')?.fragmentSource).toContain('uProgress');
    expect(shaderProgram('halo')?.fragmentSource).toContain('uBoost');
    expect(shaderProgram('halftoneHalo')?.fragmentSource).toContain('uDotCount');
    expect(shaderProgram('halftoneHalo')?.fragmentSource).toContain('uRingRadius');
    expect(shaderProgram('chromaticHalo')?.fragmentSource).toContain('uBloom');
    expect(shaderProgram('reactivePanel')).toMatchObject({
      defaultParameters: {
        emission: 0,
        reception: 0.85,
        emitterFill: 0,
        grain: 0,
        cornerRadius: 18,
      },
      replacesBaseFill: true,
    });
    expect(shaderProgram('reactivePanel')?.fragmentSource).toContain('uEmission');
    expect(shaderProgram('reactivePanel')?.fragmentSource).toContain('uReception');
    expect(shaderProgram('reactivePanel')?.fragmentSource).toContain('uEmitterFill');
    expect(shaderProgram('reactivePanel')?.fragmentSource).toContain('uGrain');
    expect(shaderProgram('reactivePanel')?.fragmentSource).not.toContain('grainFrame');
    expect(shaderProgram('reactivePanel')?.fragmentSource).toContain('uPixelScale');
    expect(shaderProgram('emberSlits')?.fragmentSource).toContain('uSlitCount');
    expect(shaderProgram('smearOrb')?.fragmentSource).toContain('uBlur');
    expect(shaderProgram('iridescentOrb')?.fragmentSource).toContain('uFlow');
    expect(shaderProgram('pointSphere')?.fragmentSource).toContain('uDensity');
    expect(shaderProgram('horizonGlow')?.fragmentSource).toContain('uBowl');
    expect(shaderProgram('lightStreaks')?.fragmentSource).toContain('uWarp');
    expect(shaderProgram('spectralDust')).toBeUndefined();
    expect(shaderProgram('solarSlices')).toBeUndefined();
    expect(shaderProgram('glassRefraction')).toMatchObject({
      usesBackdrop: true,
      fragmentSource: expect.stringContaining('uBackdrop'),
    });
    expect(shaderProgram('chromaticGlassPlate')).toMatchObject({
      usesBackdrop: true,
      replacesBaseFill: true,
      fragmentSource: expect.stringContaining('uThickness'),
    });
    expect(shaderProgram('eclipseOrb')).toMatchObject({
      name: 'eclipseOrb',
      fragmentSource: expect.stringContaining('void main()'),
    });
    expect(shaderProgram('liquidLens')).toBeUndefined();
    expect(shaderProgram('rain')?.defaultParameters).toMatchObject({ density: 0.5, angle: 12 });
    expect(shaderProgram('snow')?.fragmentSource).toContain('uDrift');
    expect(shaderProgram('wind')?.fragmentSource).toContain('uGust');
    for (const name of [
      'violetGlass',
      'violetGlassLight',
      'lumenPortal',
      'lumenPortalLight',
      'prismSlats',
      'emberMatrix',
      'pixelConstellation',
    ]) {
      expect(shaderProgram(name)).toMatchObject({
        name,
        fragmentSource: expect.stringContaining('void main()'),
      });
    }
  });

  it('allows a host to register and unregister its own program', () => {
    const custom = { name: 'custom-test', fragmentSource: 'void main() {}' };
    const unregister = registerShaderProgram(custom);

    expect(shaderProgram('custom-test')).toBe(custom);
    unregister();
    expect(shaderProgram('custom-test')).toBeUndefined();
  });
});
