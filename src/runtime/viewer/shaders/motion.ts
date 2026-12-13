import { SHADER_DEFAULTS } from './defaults';
import { shaderProgram } from './programs';

function speedOf(owner: Element): number {
  try {
    const { speed } = JSON.parse(owner.getAttribute('data-sf-shader-params') ?? '{}') as { speed?: unknown };
    return typeof speed === 'number' ? speed : SHADER_DEFAULTS.numbers.speed;
  } catch {
    return SHADER_DEFAULTS.numbers.speed;
  }
}

// Whether a shader in the drawing changes with time.
export function hasMovingShader(drawing: ParentNode): boolean {
  return [...drawing.querySelectorAll('foreignObject[data-sf-shader]')].some(owner => {
    const program = shaderProgram(owner.getAttribute('data-sf-shader') ?? '');
    return Boolean(program?.fragmentSource.includes('uTime')) && speedOf(owner) !== 0;
  });
}
