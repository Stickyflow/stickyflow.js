import type { DisplayHandle } from '../display';
import type { Emitter, OwnerRef } from '../events';
import { createChangeFlash } from './changeFlash';
import { bindDirectCamera, type DirectCameraMode } from './directCamera';
import { bindKeyboardSelection } from './keyboard';
import { bindPointerInteraction } from './pointer';
import { SelectionController } from './selectionController';
import { bindWheelZoom } from './wheel';

export interface InteractionHandle {
  getSelection(): OwnerRef[];
  select(ids: string[]): void;
  repaint(): void;
  flashChanged(ownerIds: readonly string[], color?: string): void;
  destroy(): void;
}

export interface BindInteractionOptions {
  selectable?: boolean;
  directCamera?: DirectCameraMode;
  directChanged?: (on: boolean) => void;
}

export function bindInteraction(
  display: DisplayHandle,
  emitter: Emitter,
  diagramId: string,
  options: BindInteractionOptions = {},
): InteractionHandle {
  const selectable = options.selectable ?? true;
  const direct = bindDirectCamera(display.svg, options.directCamera ?? false, on => options.directChanged?.(on));
  const selection = new SelectionController(display.svg, emitter, diagramId);
  const unbindPointer = bindPointerInteraction({ display, emitter, diagramId, selection, selectable, direct });
  const unbindWheel = bindWheelZoom(display, selection, direct);
  const unbindKeyboard = bindKeyboardSelection(display.svg, selection, selectable);
  const changeFlash = createChangeFlash(display.svg);
  return {
    getSelection: () => selection.getOwners(),
    select: ids => selection.selectIds(ids),
    repaint: () => selection.repaint(),
    flashChanged: (ownerIds, color) => changeFlash.flash(ownerIds, color),
    destroy() {
      direct.destroy();
      unbindPointer();
      unbindWheel();
      unbindKeyboard();
      changeFlash.destroy();
    },
  };
}
