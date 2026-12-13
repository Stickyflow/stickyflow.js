import { isCameraGesture, resolveOwner } from '../../dom';
import type { DisplayHandle } from '../display';
import type { Emitter } from '../events';
import { MESH_STAGE_ATTR } from '../mesh/stageTypes';
import type { DirectCamera } from './directCamera';
import { isSelectionOverlayControl, OwnerPointerController } from './pointerSelection';
import type { SelectionController } from './selectionController';

const DRAG_THRESHOLD = 4;
const LEFT_BUTTON_HELD = 1;
const RIGHT_BUTTON_HELD = 2;

interface PointerDownState {
  x: number;
  y: number;
  moved: boolean;
  panable: boolean;
}

export interface PointerInteractionBinding {
  display: DisplayHandle;
  emitter: Emitter;
  diagramId: string;
  selection: SelectionController;
  selectable: boolean;
  direct: DirectCamera;
}

class PointerInteractionSession {
  readonly #display: DisplayHandle;
  readonly #ownerPointer: OwnerPointerController;
  readonly #selectable: boolean;
  readonly #direct: DirectCamera;
  #down: PointerDownState | null = null;

  constructor(display: DisplayHandle, ownerPointer: OwnerPointerController, selectable: boolean, direct: DirectCamera) {
    this.#display = display;
    this.#ownerPointer = ownerPointer;
    this.#selectable = selectable;
    this.#direct = direct;
  }

  bind(): () => void {
    this.#display.svg.addEventListener('pointerdown', this.#onPointerDown);
    this.#display.svg.addEventListener('pointermove', this.#onPointerMove);
    this.#display.svg.addEventListener('pointerup', this.#onPointerUp);
    this.#display.svg.addEventListener('contextmenu', this.#onMenu);
    return () => this.#destroy();
  }

  // The right button moves the drawing then, so its menu stays away.
  readonly #onMenu = (event: Event): void => {
    if (this.#direct.on) {
      event.preventDefault();
    }
  };

  #holdsCamera(event: PointerEvent): boolean {
    return isCameraGesture(event) || (this.#direct.on && (event.buttons & RIGHT_BUTTON_HELD) !== 0);
  }

  // A finger is left to the page, which scrolls with it.
  #dragsGround(event: PointerEvent): boolean {
    return this.#direct.on && event.pointerType !== 'touch' && (event.buttons & LEFT_BUTTON_HELD) !== 0;
  }

  // Where a drag has nothing else to do. In a Scene it turns the camera.
  #isGround(target: Element | null): boolean {
    if (isSelectionOverlayControl(target) || target?.closest(`[${MESH_STAGE_ATTR}]`)) {
      return false;
    }
    return !this.#selectable || !resolveOwner(target);
  }

  readonly #onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    this.#down = {
      x: event.clientX,
      y: event.clientY,
      moved: false,
      panable: this.#holdsCamera(event) || this.#isGround(target),
    };
  };

  readonly #onPointerMove = (event: PointerEvent): void => {
    if (this.#continueDrag(event)) {
      return;
    }
    if (this.#selectable) {
      this.#ownerPointer.hover(event);
    }
  };

  readonly #onPointerUp = (event: PointerEvent): void => {
    const wasDrag = this.#down?.moved ?? false;
    this.#down = null;
    // Only the main button selects: the right one opens a menu for what is already selected.
    if (!wasDrag && this.#selectable && event.button === 0) {
      this.#ownerPointer.select(event);
    }
  };

  #continueDrag(event: PointerEvent): boolean {
    if (!this.#down) {
      return false;
    }
    if (!this.#down.moved && Math.hypot(event.clientX - this.#down.x, event.clientY - this.#down.y) > DRAG_THRESHOLD) {
      this.#down.moved = true;
    }
    if (!this.#down.moved) {
      return false;
    }
    if (this.#down.panable && (this.#holdsCamera(event) || this.#dragsGround(event))) {
      if (this.#direct.on && event.isTrusted) {
        this.#display.svg.setPointerCapture?.(event.pointerId);
      }
      this.#display.panBy(event.movementX, event.movementY);
    }
    return true;
  }

  #destroy(): void {
    this.#display.svg.removeEventListener('pointerdown', this.#onPointerDown);
    this.#display.svg.removeEventListener('pointermove', this.#onPointerMove);
    this.#display.svg.removeEventListener('pointerup', this.#onPointerUp);
    this.#display.svg.removeEventListener('contextmenu', this.#onMenu);
  }
}

export function bindPointerInteraction(binding: PointerInteractionBinding): () => void {
  const { display, emitter, diagramId, selection, selectable, direct } = binding;
  const ownerPointer = new OwnerPointerController(display.svg, emitter, diagramId, selection);
  return new PointerInteractionSession(display, ownerPointer, selectable, direct).bind();
}
