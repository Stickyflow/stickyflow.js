import { isCameraGesture } from '../../dom';
import type { DisplayHandle } from '../display';
import type { DirectCamera } from './directCamera';
import type { SelectionController } from './selectionController';

const NOTCH_PIXELS = 100;

// A key or a pinch zooms by a fixed step. The plain wheel zooms by how far it turned, as a trackpad sends many small turns.
export function wheelZoomFactor(event: { ctrlKey: boolean; metaKey: boolean; deltaY: number }): number {
  if (isCameraGesture(event)) {
    return event.deltaY < 0 ? 1.1 : 1 / 1.1;
  }
  return 1.1 ** -Math.max(-1, Math.min(1, event.deltaY / NOTCH_PIXELS));
}

export function bindWheelZoom(
  display: DisplayHandle,
  selection: SelectionController,
  direct: DirectCamera,
): () => void {
  const onWheel = (event: WheelEvent) => {
    if (!direct.on && !isCameraGesture(event)) {
      return;
    }
    event.preventDefault();
    display.zoomBy(wheelZoomFactor(event), event.clientX, event.clientY);
    selection.repaint();
  };
  display.svg.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    display.svg.removeEventListener('wheel', onWheel);
  };
}
