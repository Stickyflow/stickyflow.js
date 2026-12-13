export type DirectCameraMode = boolean | 'pressed';

export interface DirectCamera {
  readonly on: boolean;
  destroy(): void;
}

// With 'pressed' the camera is direct from a press on the drawing until the pointer leaves it, so the page scrolls past it.
export function bindDirectCamera(
  svg: SVGSVGElement,
  mode: DirectCameraMode,
  changed: (on: boolean) => void,
): DirectCamera {
  let on = mode === true;
  changed(on);
  const set = (next: boolean): void => {
    if (next !== on) {
      on = next;
      changed(on);
    }
  };
  const onPress = (event: PointerEvent): void => {
    if (event.button === 0 || event.button === 1) {
      set(true);
    }
  };
  const onLeave = (): void => set(false);
  if (mode === 'pressed') {
    svg.addEventListener('pointerdown', onPress, { capture: true });
    svg.addEventListener('pointerleave', onLeave);
  }
  return {
    get on() {
      return on;
    },
    destroy() {
      svg.removeEventListener('pointerdown', onPress, { capture: true });
      svg.removeEventListener('pointerleave', onLeave);
    },
  };
}
