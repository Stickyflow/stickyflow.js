import { buttonProgram } from './builtins/button';
import { chromaticGlassPlateProgram } from './builtins/chromaticGlassPlate';
import { chromaticHaloProgram } from './builtins/chromaticHalo';
import { cityMapProgram } from './builtins/cityMap';
import { depthGlowProgram } from './builtins/depthGlow';
import { eclipseOrbProgram } from './builtins/eclipseOrb';
import { emberMatrixProgram } from './builtins/emberMatrix';
import { emberSlitsProgram } from './builtins/emberSlits';
import { focusGridProgram } from './builtins/focusGrid';
import { glassDotsProgram } from './builtins/glassDots';
import { glassRefractionProgram } from './builtins/glassRefraction';
import { glowCardProgram } from './builtins/glowCard';
import { grainProgram } from './builtins/grain';
import { halftoneHaloProgram } from './builtins/halftoneHalo';
import { haloProgram } from './builtins/halo';
import { heatGlowProgram } from './builtins/heatGlow';
import { horizonGlowProgram } from './builtins/horizonGlow';
import { iridescentOrbProgram } from './builtins/iridescentOrb';
import { ledMatrixProgram } from './builtins/ledMatrix';
import { lightBandProgram } from './builtins/lightBand';
import { lightStreaksProgram } from './builtins/lightStreaks';
import { lumenPortalProgram } from './builtins/lumenPortal';
import { lumenPortalLightProgram } from './builtins/lumenPortalLight';
import { orbProgram } from './builtins/orb';
import { pixelConstellationProgram } from './builtins/pixelConstellation';
import { plasmaGaugeProgram } from './builtins/plasmaGauge';
import { pointSphereProgram } from './builtins/pointSphere';
import { prismSlatsProgram } from './builtins/prismSlats';
import { prismSmearProgram } from './builtins/prismSmear';
import { pulseLineProgram } from './builtins/pulseLine';
import { rainProgram } from './builtins/rain';
import { reactivePanelProgram } from './builtins/reactivePanel';
import { rulerProgram } from './builtins/ruler';
import { signalSmearProgram } from './builtins/signalSmear';
import { silkFoldsProgram } from './builtins/silkFolds';
import { smearOrbProgram } from './builtins/smearOrb';
import { snowProgram } from './builtins/snow';
import { spectrumBandsProgram } from './builtins/spectrumBands';
import { tickScaleProgram } from './builtins/tickScale';
import { typewriterLayersProgram } from './builtins/typewriterLayers';
import { violetGlassProgram } from './builtins/violetGlass';
import { violetGlassLightProgram } from './builtins/violetGlassLight';
import { vortexProgram } from './builtins/vortex';
import { wavesProgram } from './builtins/waves';
import { windProgram } from './builtins/wind';
import { wornProgram } from './builtins/worn';
import type { ShaderProgram } from './types';

const builtins = [
  orbProgram,
  haloProgram,
  halftoneHaloProgram,
  chromaticHaloProgram,
  chromaticGlassPlateProgram,
  glassRefractionProgram,
  emberSlitsProgram,
  smearOrbProgram,
  pixelConstellationProgram,
  plasmaGaugeProgram,
  tickScaleProgram,
  rulerProgram,
  buttonProgram,
  prismSlatsProgram,
  eclipseOrbProgram,
  emberMatrixProgram,
  violetGlassProgram,
  violetGlassLightProgram,
  lumenPortalProgram,
  lumenPortalLightProgram,
  reactivePanelProgram,
  ledMatrixProgram,
  lightBandProgram,
  silkFoldsProgram,
  glowCardProgram,
  glassDotsProgram,
  vortexProgram,
  wavesProgram,
  iridescentOrbProgram,
  pointSphereProgram,
  horizonGlowProgram,
  lightStreaksProgram,
  pulseLineProgram,
  grainProgram,
  cityMapProgram,
  wornProgram,
  rainProgram,
  heatGlowProgram,
  focusGridProgram,
  spectrumBandsProgram,
  signalSmearProgram,
  prismSmearProgram,
  typewriterLayersProgram,
  depthGlowProgram,
  snowProgram,
  windProgram,
];
const programs = new Map<string, ShaderProgram>(builtins.map(program => [program.name, program]));

export function registerShaderProgram(program: ShaderProgram): () => void {
  if (!program.name.trim()) {
    throw new Error('registerShaderProgram: name must not be empty.');
  }
  if (!program.fragmentSource.includes('void main')) {
    throw new Error(`registerShaderProgram: "${program.name}" has no main function.`);
  }
  programs.set(program.name, program);
  return () => {
    if (programs.get(program.name) === program) {
      programs.delete(program.name);
    }
  };
}

export function shaderProgram(name: string): ShaderProgram | undefined {
  return programs.get(name);
}
