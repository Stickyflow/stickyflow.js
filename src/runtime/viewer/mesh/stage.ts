import { createSurfaceClock, type SurfaceClock } from '../shaders/surfaceClock';
import { MeshStage } from './meshStage';
import {
  dataOf,
  MESH_HANDLES_ATTR,
  MESH_STAGE_ATTR,
  type MeshCamera,
  type MeshObjectPoint,
  type MeshObjectQuery,
  type MeshPoint,
  type MeshPointQuery,
  type MeshStageFlags,
  type MeshStageOptions,
  type MeshStagesHandle,
} from './stageTypes';

export type { MeshObjectBox } from './handles';
export type {
  MeshCamera,
  MeshHandleChange,
  MeshObjectPoint,
  MeshObjectQuery,
  MeshPoint,
  MeshPointQuery,
  MeshStageEvents,
  MeshStageFlags,
  MeshStageOptions,
  MeshStagesHandle,
} from './stageTypes';
export { MESH_HANDLES_ATTR, MESH_STAGE_ATTR } from './stageTypes';

class MeshStages implements MeshStagesHandle {
  private readonly stages = new Map<string, MeshStage>();
  private readonly pending = new Map<string, number | string>();
  private editing = true;
  private grid = false;
  private directCamera = false;
  private followers: readonly string[] = [];
  private plainShadows = true;
  private movingShadows = true;
  private steadyCamera = false;
  private tracing = true;
  private readonly clock: SurfaceClock;
  private flags: MeshStageFlags = { hidden: [], locked: [] };
  private readonly svg: SVGSVGElement;
  private readonly options: MeshStageOptions;

  constructor(svg: SVGSVGElement, options: MeshStageOptions) {
    this.svg = svg;
    this.options = options;
    this.clock = createSurfaceClock(svg.ownerDocument.defaultView);
    if (options.interactive) {
      svg.addEventListener('pointerdown', this.onPointerDown);
    }
    this.refresh();
  }

  private hosts(): Element[] {
    return [...this.svg.querySelectorAll(`foreignObject[${MESH_STAGE_ATTR}]`)];
  }

  refresh(): void {
    const seen = new Set<string>();
    for (const host of this.hosts()) {
      const id = dataOf(host)?.id;
      if (!id) {
        continue;
      }
      seen.add(id);
      const stage = this.stages.get(id);
      if (stage) {
        stage.update(host);
      } else {
        const created = new MeshStage(host, this.svg, this.options, this.clock);
        created.setEditing(this.editing);
        created.setGrid(this.grid);
        created.setDirectCamera(this.directCamera);
        created.setFollowers(this.followers);
        created.setPlainShadows(this.plainShadows);
        created.setMovingShadows(this.movingShadows);
        created.setSteadyCamera(this.steadyCamera);
        created.setTracing(this.tracing);
        created.setFlags(this.flags);
        this.stages.set(id, created);
      }
    }
    for (const [id, stage] of this.stages) {
      if (!seen.has(id)) {
        stage.destroy();
        this.stages.delete(id);
      }
    }
    this.applyPending();
  }

  // A press anywhere else lets go of the mesh that is selected.
  private readonly onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    if (target?.closest(`[${MESH_HANDLES_ATTR}]`)) {
      return;
    }
    const inside = target?.closest(`foreignObject[${MESH_STAGE_ATTR}]`);
    for (const stage of this.stages.values()) {
      if (stage.element !== inside) {
        stage.select(null);
      }
    }
  };

  setValue(meshId: string, property: string, value: number | string): boolean {
    this.pending.set(`${meshId}\n${property}`, value);
    return this.applyPending();
  }

  // A value can come before the stage of its mesh is there, so it waits for it.
  private applyPending(): boolean {
    let found = false;
    for (const [key, value] of this.pending) {
      const [id, property] = key.split('\n');
      for (const stage of this.stages.values()) {
        if (stage.hasMesh(id)) {
          stage.setValue(id, property, value);
          this.pending.delete(key);
          found = true;
        }
      }
    }
    return found;
  }

  clearValues(): void {
    this.pending.clear();
    for (const stage of this.stages.values()) {
      stage.clearValues();
    }
  }

  setFlags(flags: MeshStageFlags): void {
    this.flags = flags;
    for (const stage of this.stages.values()) {
      stage.setFlags(flags);
    }
  }

  selectItem(id: string | null): boolean {
    let found = false;
    for (const stage of this.stages.values()) {
      if (id && !found && stage.selectItem(id)) {
        found = true;
      } else {
        stage.select(null);
      }
    }
    return found;
  }

  setEditing(editing: boolean): void {
    this.editing = editing;
    for (const stage of this.stages.values()) {
      stage.setEditing(editing);
    }
  }

  setSteadyCamera(steady: boolean): void {
    this.steadyCamera = steady;
    for (const stage of this.stages.values()) {
      stage.setSteadyCamera(steady);
    }
  }

  setTracing(tracing: boolean): void {
    this.tracing = tracing;
    for (const stage of this.stages.values()) {
      stage.setTracing(tracing);
    }
  }

  setPaused(paused: boolean): void {
    this.clock.setPaused(paused);
  }

  moves(): boolean {
    return [...this.stages.values()].some(stage => stage.moves());
  }

  setPlainShadows(on: boolean): void {
    this.plainShadows = on;
    for (const stage of this.stages.values()) {
      stage.setPlainShadows(on);
    }
  }

  setMovingShadows(on: boolean): void {
    this.movingShadows = on;
    for (const stage of this.stages.values()) {
      stage.setMovingShadows(on);
    }
  }

  setFollowers(ids: readonly string[]): void {
    this.followers = ids;
    for (const stage of this.stages.values()) {
      stage.setFollowers(ids);
    }
  }

  setDirectCamera(direct: boolean): void {
    this.directCamera = direct;
    for (const stage of this.stages.values()) {
      stage.setDirectCamera(direct);
    }
  }

  setGrid(grid: boolean): void {
    this.grid = grid;
    for (const stage of this.stages.values()) {
      stage.setGrid(grid);
    }
  }

  objectAt(clientX: number, clientY: number, options?: MeshObjectQuery): MeshObjectPoint | null {
    for (const stage of this.stages.values()) {
      const found = stage.objectAt(clientX, clientY, options);
      if (found) {
        return found;
      }
    }
    return null;
  }

  camera(): MeshCamera | null {
    for (const stage of this.stages.values()) {
      const found = stage.camera();
      if (found) {
        const [x, y, z] = found.target;
        return { orbit: found.orbit, target: { x, y, z } };
      }
    }
    return null;
  }

  setCamera(camera: Partial<MeshCamera>, animate: boolean): void {
    const { target } = camera;
    for (const stage of this.stages.values()) {
      stage.setCamera({ orbit: camera.orbit, target: target && [target.x, target.y, target.z] }, animate);
    }
  }

  pointAt(clientX: number, clientY: number, query?: MeshPointQuery): MeshPoint | null {
    for (const stage of this.stages.values()) {
      const found = stage.pointAt(clientX, clientY, query);
      if (found) {
        return found;
      }
    }
    return null;
  }

  screenOf(point: readonly number[]): { x: number; y: number } | null {
    for (const stage of this.stages.values()) {
      const found = stage.screenOf(point);
      if (found) {
        return found;
      }
    }
    return null;
  }

  edgesOf(id: string): Float32Array | null {
    for (const stage of this.stages.values()) {
      const found = stage.edgesOf(id);
      if (found) {
        return found;
      }
    }
    return null;
  }

  placeOf(id: string): [number, number, number] | null {
    for (const stage of this.stages.values()) {
      const found = stage.placeOf(id);
      if (found) {
        return found;
      }
    }
    return null;
  }

  capture(): Array<string | undefined> {
    return this.hosts().map(host => this.stages.get(dataOf(host)?.id ?? '')?.capture());
  }

  destroy(): void {
    this.svg.removeEventListener('pointerdown', this.onPointerDown);
    for (const stage of this.stages.values()) {
      stage.destroy();
    }
    this.stages.clear();
  }
}

export function mountMeshStages(svg: SVGSVGElement, options: MeshStageOptions): MeshStagesHandle {
  return new MeshStages(svg, options);
}
