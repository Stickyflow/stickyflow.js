import { DEFAULT_LIGHT, type Mesh, type MeshGround, type Vec3 } from '../../../model/mesh';
import type { SurfaceClock } from '../shaders/surfaceClock';
import { Accumulation, halton } from './accumulation';
import {
  type Box,
  boxCenter,
  boxCorner,
  boxDiagonal,
  type Camera,
  emptyBox,
  growBox,
  project,
  toWindow,
} from './camera';
import type { EnvironmentImage, SkyLight } from './environment';
import { ENVIRONMENT_UNIFORMS, EnvironmentMap } from './environmentMap';
import { featureEdges } from './featureEdges';
import { link, linkProgram, type Program, QUAD, requireObject } from './gl';
import type { MaterialMapName, MeshAsset, MeshPrimitive } from './glb';
import { colorOf, type Lighting, lightingOf, MOST_SIDE_LIGHTS } from './lighting';
import {
  identity,
  type Mat4,
  modelMatrix,
  multiply,
  normalize,
  normalMatrix,
  transformPoint,
  windowMatrix,
} from './matrix';
import { MeshProbe } from './meshProbe';
import { SCREEN_OCCLUSION_UNIFORMS, ScreenOcclusion } from './screenOcclusion';
import { GROUND_FRAGMENT } from './shaders/ground';
import { FRAGMENT, GLOW_FRAGMENT, GLOW_VERTEX } from './shaders/mesh';
import { cornerCut, PLANE_FRAGMENT, PLANE_VERTEX } from './shaders/plane';
import { type Caster, ENVIRONMENT_SHADOW, ShadowMap, SUN_SHADOW, shadowUniforms } from './shadowMap';
import { PathTracer } from './trace/pathTracer';
import type { TraceMapName, TracePart } from './trace/sceneData';

// One layer of a flat surface: a picture, or a shader with the part of the surface it covers, as left, top, width and height from 0 to 1.
export type PlaneLayer =
  | { texture: WebGLTexture }
  | { program: WebGLProgram; upload(time?: number): void; rect: readonly [number, number, number, number] };

export interface Plane {
  id: string;
  // Takes a square from -1 to 1 to its place in the world.
  matrix: Mat4;
  layers: readonly PlaneLayer[];
}

interface GpuPrimitive {
  vao: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  count: number;
  indexType?: number;
  transform: Mat4;
  source: MeshPrimitive;
  bounds: Box;
  textures: Partial<Record<MaterialMapName, WebGLTexture>>;
}

// One part of one mesh at its place in the world.
interface Instance {
  mesh: Mesh;
  primitive: GpuPrimitive;
  world: Mat4;
}

const OCCLUSION_MARGIN = 0.004;
// Unit 1 holds the shadow map.
const MAP_SLOTS: ReadonlyArray<{ name: MaterialMapName; unit: number; has: string; sampler: string }> = [
  { name: 'base', unit: 0, has: 'uHasTexture', sampler: 'uTexture' },
  { name: 'normal', unit: 2, has: 'uHasNormal', sampler: 'uNormalMap' },
  { name: 'surface', unit: 3, has: 'uHasSurface', sampler: 'uSurfaceMap' },
  { name: 'occlusion', unit: 4, has: 'uHasOcclusion', sampler: 'uOcclusionMap' },
  { name: 'emissive', unit: 5, has: 'uHasEmissive', sampler: 'uEmissiveMap' },
];
const MAP_UNIFORMS = MAP_SLOTS.filter(slot => slot.name !== 'base').flatMap(slot => [slot.has, slot.sampler]);
const COLOR_MAPS: ReadonlySet<MaterialMapName> = new Set(['base', 'emissive']);
// How large the sun looks, in degrees, in a Scene with an environment.
const DEFAULT_SOFTNESS = 1.5;
const PLAIN_GROUND_SHADOW = 0.32;
// How much light the ground loses under what stands on it, when only the ground has a shadow.
const PLAIN_GROUND_SHADE = 0.5;
// What a ground without a color throws light back with: about as much as a page does.
const PAGE_COLOR: Vec3 = [0.8, 0.8, 0.8];
// How much the light is scaled before the filmic curve. An environment is lit evenly, so it can be brighter.
const PLAIN_EXPOSURE = 0.45;
const ENVIRONMENT_EXPOSURE = 0.7;
// A still picture waits this long after the last change, then adds up this many frames.
const SETTLE_MS = 150;
const STILL_FRAMES = 192;
// Before this many frames the sum is not shown yet, as single frames have hard edges and one light each, and a sum of few is
// grainy. Until then the picture stays as it was while it moved.
const STILL_SHOWN_FROM = 64;
const SHADOW_NAMES = [
  ...shadowUniforms(SUN_SHADOW),
  ...shadowUniforms(ENVIRONMENT_SHADOW),
  'uEnvMode',
  'uEnvDirection',
  'uEnvLight',
  'uEnvLightColor',
  'uEnvGround',
  'uStill',
];
// Two numbers that fill a square evenly, however many are taken: the steps of the R2 sequence.
const R2 = [0.7548776662466927, 0.5698402909980532];

// The light of the environment that a frame shows: none, the one large light of a moving picture, or one light of a still one.
type EnvironmentLight =
  | { mode: 0 }
  | { mode: 1; direction: Vec3; softness: number; strength: number }
  | { mode: 2; direction: Vec3; color: Vec3; ground: number };

export interface DrawOptions {
  shadows?: boolean;
  planes?: readonly Plane[];
  lighting?: Lighting;
  grid?: boolean;
  environmentTurn?: number;
  // Brighter or darker than usual, in stops.
  exposure?: number;
  // What lies far away is lost in haze of a color, by as much as this at the far side of the scene.
  haze?: { amount: number; color?: string };
  ground?: MeshGround;
  // The picture may be refined over several frames, as nothing in it moves.
  still?: boolean;
  // A surface in it runs a shader. Traced, the still picture holds that shader at the moment it began; not traced, the
  // picture is not refined, so the shader goes on.
  moving?: boolean;
  // The space a Scene with nothing in it takes, so its ground and its grid are drawn.
  space?: Box;
}

// The lights from the side as the shaders take them: two of them, and one that is not there is dark and shines from above.
function sideLights(lighting: Lighting): { directions: Float32Array; lights: Float32Array } {
  const directions = new Float32Array(MOST_SIDE_LIGHTS * 3);
  const lights = new Float32Array(MOST_SIDE_LIGHTS * 3);
  for (let index = 0; index < MOST_SIDE_LIGHTS; index++) {
    const side = lighting.sides[index];
    directions.set(side?.direction ?? [0, 1, 0], index * 3);
    lights.set(side?.light ?? [0, 0, 0], index * 3);
  }
  return { directions, lights };
}

const HAZE_COLOR = '#e6ebf2';

// The haze of a frame: its color as a screen shows it, how much of it there is, and from what distance to what distance from
// the eye it grows, which is from the near side of the scene to its far side.
function hazeOf(
  haze: DrawOptions['haze'],
  eye: Vec3,
  box: Box,
): { color: Vec3; amount: number; near: number; far: number } {
  const color = (colorOf(haze?.color) ?? colorOf(HAZE_COLOR) ?? [1, 1, 1]).map(value => value ** (1 / 2.2)) as Vec3;
  const away = Math.hypot(...box.min.map((low, axis) => (low + box.max[axis]) / 2 - eye[axis]));
  const radius = Math.max(boxDiagonal(box) / 2, 1e-3);
  const amount = Math.min(Math.max(haze?.amount ?? 0, 0), 1);
  return { color, amount, near: Math.max(away - radius, 0), far: away + radius };
}

// What a frame of a still picture changes: where the camera stands within a pixel, and which light of the environment it shows.
interface StillFrame {
  index: number;
  shift: [number, number];
  light: SkyLight | null;
}

// How much of the light goes through a part as through glass: what the document says, or else the file.
const transmissionOf = ({ mesh, primitive }: Instance): number =>
  Math.min(1, Math.max(0, mesh.transmission ?? primitive.source.material.transmission));

const isSeeThrough = (instance: Instance): boolean =>
  instance.mesh.opacity < 1 || instance.primitive.source.material.blend || transmissionOf(instance) > 0;

// The corners of a flat surface, for a tracer: a square from -1 to 1, with its picture from corner to corner.
const SQUARE = {
  positions: new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
  uvs: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
  indices: [0, 1, 2, 2, 1, 3],
};

// Draws meshes with WebGL2. It knows nothing of SFL or SVG: it gets assets, and what the document says about each mesh.
export class MeshRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly main: Program;
  private readonly probe: MeshProbe;
  private readonly ground: Program;
  private readonly planePrograms = new Map<string, WebGLProgram>();
  private readonly mvpLocations = new Map<WebGLProgram, WebGLUniformLocation | null>();
  private readonly planeTextures = new Set<WebGLTexture>();
  private readonly picture: WebGLProgram;
  private readonly pictureSampler: WebGLUniformLocation | null;
  private readonly pictureStill: WebGLUniformLocation | null;
  private readonly planeQuad: WebGLVertexArrayObject;
  private readonly glow: WebGLProgram;
  readonly planeBuffer: WebGLBuffer;
  private readonly assets = new Map<string, GpuPrimitive[]>();
  private readonly shadows: ShadowMap;
  private readonly environment: EnvironmentMap;
  private readonly occlusion: ScreenOcclusion;
  private readonly environmentShadows: ShadowMap;
  private readonly accumulation: Accumulation;
  private readonly tracer: PathTracer;
  private readonly textureSizes = new Map<WebGLTexture, [number, number]>();
  // Counts what changes the look of the meshes besides the document: pictures that arrive and environments.
  private generation = 0;
  private stillKey = '';
  // The moment a still picture began, in seconds: the time its shaders are drawn at in every frame of it.
  private stillTime = 0;
  private settled = 0;
  private readonly groundQuad: WebGLVertexArrayObject | null;
  private readonly groundBuffer: WebGLBuffer | null;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const common = ['uModel', 'uViewProjection', 'uNormal', 'uLight'];
    this.main = link(gl, FRAGMENT, [
      ...common,
      ...SHADOW_NAMES,
      'uShadows',
      'uKey',
      'uPoint',
      'uSun',
      'uSideDirection',
      'uSide',
      'uGlare',
      'uSky',
      'uFloor',
      'uFill',
      'uBase',
      'uMetallic',
      'uRoughness',
      'uEye',
      'uHasTexture',
      'uTexture',
      ...MAP_UNIFORMS,
      'uNormalScale',
      'uOcclusionStrength',
      'uEmissive',
      ...ENVIRONMENT_UNIFORMS,
      ...SCREEN_OCCLUSION_UNIFORMS,
      'uExposure',
      'uHaze',
      'uHazeRange',
      'uMirror',
    ]);
    this.ground = link(gl, GROUND_FRAGMENT, [
      ...common,
      ...SHADOW_NAMES,
      'uDarkness',
      'uCenter',
      'uFade',
      'uStrength',
      'uGrid',
      'uCell',
      'uContact',
      'uReach',
      'uStage',
      'uBasePass',
      'uGroundColor',
      ...SCREEN_OCCLUSION_UNIFORMS,
    ]);

    this.picture = this.linkPlane(PLANE_FRAGMENT);
    this.pictureSampler = gl.getUniformLocation(this.picture, 'uPicture');
    this.pictureStill = gl.getUniformLocation(this.picture, 'uStill');
    this.planeQuad = requireObject(gl.createVertexArray(), 'vertex array');
    this.planeBuffer = requireObject(gl.createBuffer(), 'buffer');
    gl.bindVertexArray(this.planeQuad);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.planeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.groundQuad = gl.createVertexArray();
    this.groundBuffer = gl.createBuffer();
    gl.bindVertexArray(this.groundQuad);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.groundBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.probe = new MeshProbe(gl);
    this.shadows = new ShadowMap(gl);
    this.glow = linkProgram(gl, GLOW_VERTEX, GLOW_FRAGMENT, made => gl.bindAttribLocation(made, 0, 'aPosition'));
    this.environment = new EnvironmentMap(gl, this.planeQuad);
    this.occlusion = new ScreenOcclusion(gl, this.planeQuad, this.groundQuad);
    this.environmentShadows = new ShadowMap(gl, ENVIRONMENT_SHADOW);
    this.accumulation = new Accumulation(gl, this.planeQuad);
    this.tracer = new PathTracer(gl, this.planeQuad);
  }

  // The shaders of the 2D drawing are written for this type of context, and they run in a newer one as they are.
  get shaderContext(): WebGLRenderingContext {
    return this.gl as unknown as WebGLRenderingContext;
  }

  // A program for a surface, kept for all that use the same one. It is written in the older form of the language, as shaders are.
  // A shader of the drawing can be cut to round corners; the picture of the drawing has them already.
  linkPlane(fragmentSource: string, corners = false): WebGLProgram {
    const source = corners ? cornerCut(fragmentSource) : fragmentSource;
    const known = this.planePrograms.get(source);
    if (known) {
      return known;
    }
    const { gl } = this;
    const program = linkProgram(gl, PLANE_VERTEX, source, made => gl.bindAttribLocation(made, 0, 'aPosition'));
    this.planePrograms.set(source, program);
    this.mvpLocations.set(program, gl.getUniformLocation(program, 'uMvp'));
    return program;
  }

  // A picture for a surface, with smaller copies, so that small text does not flicker.
  planeTexture(source: TexImageSource): WebGLTexture {
    const { gl } = this;
    const texture = requireObject(gl.createTexture(), 'texture');
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic');
    if (anisotropic) {
      gl.texParameterf(
        gl.TEXTURE_2D,
        anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    }
    this.planeTextures.add(texture);
    this.generation++;
    return texture;
  }

  deleteTexture(texture: WebGLTexture): void {
    this.planeTextures.delete(texture);
    this.gl.deleteTexture(texture);
  }

  // Lights the meshes with a picture of the world around them, or with the sun and sky alone when there is none.
  setEnvironment(image: EnvironmentImage | null): void {
    this.environment.set(image);
    this.generation++;
  }

  hasAsset(asset: string): boolean {
    return this.assets.has(asset);
  }

  // Releases every model but these. A document that changes its models would otherwise keep all it ever had.
  keepAssets(used: ReadonlySet<string>): void {
    const { gl } = this;
    for (const [asset, primitives] of this.assets) {
      if (used.has(asset)) {
        continue;
      }
      for (const primitive of primitives) {
        gl.deleteVertexArray(primitive.vao);
        for (const buffer of primitive.buffers) {
          gl.deleteBuffer(buffer);
        }
        for (const texture of Object.values(primitive.textures)) {
          gl.deleteTexture(texture);
        }
      }
      this.assets.delete(asset);
      this.generation++;
    }
  }

  // Off, the still picture is not traced: the stage shows the quick picture only.
  tracing = true;
  clock: SurfaceClock | undefined;
  // Off, a picture that is not traced has no shadows of the environment, neither on the meshes nor on the ground. Only the
  // traced one has them.
  plainShadows = true;

  addAsset(asset: string, mesh: MeshAsset): void {
    this.generation++;
    this.assets.set(
      asset,
      mesh.primitives.map(primitive => this.upload(primitive)),
    );
  }

  setTexture(asset: string, primitiveIndex: number, name: MaterialMapName, image: ImageBitmap): void {
    this.generation++;
    const primitive = this.assets.get(asset)?.[primitiveIndex];
    if (!primitive) {
      return;
    }
    const { gl } = this;
    const sampler = primitive.source.material.maps[name]?.sampler;
    // A picture that is given again takes the place of the one before it.
    const before = primitive.textures[name];
    if (before) {
      this.textureSizes.delete(before);
      gl.deleteTexture(before);
    }
    const texture = requireObject(gl.createTexture(), 'texture');
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      COLOR_MAPS.has(name) ? gl.SRGB8_ALPHA8 : gl.RGBA8,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      image,
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, sampler?.magFilter ?? gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, sampler?.minFilter ?? gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, sampler?.wrapS ?? gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, sampler?.wrapT ?? gl.REPEAT);
    primitive.textures[name] = texture;
    this.textureSizes.set(texture, [image.width, image.height]);
  }

  private upload(source: MeshPrimitive): GpuPrimitive {
    const { gl } = this;
    const vao = requireObject(gl.createVertexArray(), 'vertex array');
    gl.bindVertexArray(vao);
    const attribute = (location: number, data: Float32Array, size: number): WebGLBuffer | null => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      return buffer;
    };
    const buffers = [attribute(0, source.positions, 3), attribute(1, source.normals, 3)];
    if (source.uvs) {
      buffers.push(attribute(2, source.uvs, 2));
    }
    let indexType: number | undefined;
    if (source.indices) {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, source.indices, gl.STATIC_DRAW);
      buffers.push(buffer);
      indexType =
        source.indices instanceof Uint32Array
          ? gl.UNSIGNED_INT
          : source.indices instanceof Uint16Array
            ? gl.UNSIGNED_SHORT
            : gl.UNSIGNED_BYTE;
    }
    gl.bindVertexArray(null);
    const bounds = emptyBox();
    const { positions } = source;
    for (let i = 0; i < positions.length; i += 3) {
      growBox(bounds, [positions[i], positions[i + 1], positions[i + 2]]);
    }
    return {
      vao,
      buffers: buffers.filter((buffer): buffer is WebGLBuffer => buffer !== null),
      count: source.indices ? source.indices.length : source.positions.length / 3,
      indexType,
      transform: source.transform,
      source,
      bounds,
      textures: {},
    };
  }

  private instances(meshes: readonly Mesh[]): Instance[] {
    return meshes.flatMap(mesh => {
      const placed = modelMatrix(mesh.position, mesh.rotation, mesh.scale);
      return (this.assets.get(mesh.asset) ?? []).map(primitive => ({
        mesh,
        primitive,
        world: multiply(placed, primitive.transform),
      }));
    });
  }

  private boxOf(instances: readonly Instance[], planes: readonly Plane[]): Box | undefined {
    const box = emptyBox();
    for (const { primitive, world } of instances) {
      for (let index = 0; index < 8; index++) {
        growBox(box, transformPoint(world, boxCorner(primitive.bounds, index)));
      }
    }
    for (const plane of planes) {
      for (const corner of [
        [-1, -1, 0],
        [1, -1, 0],
        [-1, 1, 0],
        [1, 1, 0],
      ]) {
        growBox(box, transformPoint(plane.matrix, corner));
      }
    }
    return Number.isFinite(box.min[0]) ? box : undefined;
  }

  // Where a scene stands. The ground stays where the meshes stand when nothing has lifted them, and the box reaches down to it,
  // so the shadows of what is lifted still fall on it. A grid and a ground with a color reach further than the shadows do.
  private standing(
    instances: readonly Instance[],
    measured: Box,
    options: DrawOptions,
  ): { floor: number; wide: boolean; box: Box } {
    const floor = options.ground?.height ?? this.floorOf(instances) ?? measured.min[1];
    return {
      floor,
      wide: (options.grid ?? false) || Boolean(options.ground?.color),
      box: { min: [measured.min[0], Math.min(measured.min[1], floor), measured.min[2]], max: measured.max },
    };
  }

  // The height of the ground: the lowest point of the meshes as they stand at the height the files give them, before the document
  // or a drag lifts or lowers them. So a mesh that is lifted leaves the ground, and the ground does not follow it.
  private floorOf(instances: readonly Instance[]): number | undefined {
    let floor = Infinity;
    for (const { mesh, primitive, world } of instances) {
      for (let index = 0; index < 8; index++) {
        floor = Math.min(floor, transformPoint(world, boxCorner(primitive.bounds, index))[1] - mesh.position[1]);
      }
    }
    return Number.isFinite(floor) ? floor : undefined;
  }

  // The box around what stands on the stage, from the corners of the box of each part, so it costs the same for a million triangles.
  // The edges of a mesh as they stand, in the world: two points each. Null while its model is not there.
  edges(mesh: Mesh): Float32Array | null {
    const parts = this.instances([mesh]);
    if (parts.length === 0) {
      return null;
    }
    const lists = parts.map(({ primitive, world }) => {
      const own = featureEdges(primitive.source);
      const placed = new Float32Array(own.length);
      for (let i = 0; i < own.length; i += 3) {
        placed.set(transformPoint(world, own, i), i);
      }
      return placed;
    });
    const all = new Float32Array(lists.reduce((sum, list) => sum + list.length, 0));
    let at = 0;
    for (const list of lists) {
      all.set(list, at);
      at += list.length;
    }
    return all;
  }

  box(meshes: readonly Mesh[], planes: readonly Plane[] = []): Box | undefined {
    return this.boxOf(this.instances(meshes), planes);
  }

  // What lies under a point of the canvas, and how far away.
  private find(meshes: readonly Mesh[], camera: Camera, x: number, y: number): { id: string; distance: number } | null {
    const targets = this.instances(meshes).map(({ mesh, primitive, world }) => ({
      id: mesh.id,
      bounds: primitive.bounds,
      world,
      draw: () => this.drawPrimitive(primitive),
    }));
    return this.probe.find(targets, camera, x, y);
  }

  // Which mesh lies under a point of the canvas.
  pick(meshes: readonly Mesh[], camera: Camera, x: number, y: number): string | null {
    return this.find(meshes, camera, x, y)?.id ?? null;
  }

  // How far away the mesh under a point of the canvas is.
  meshDistance(meshes: readonly Mesh[], camera: Camera, x: number, y: number): number | undefined {
    return this.find(meshes, camera, x, y)?.distance;
  }

  // Whether a mesh lies between the camera and a point of the world.
  occluded(meshes: readonly Mesh[], camera: Camera, point: readonly number[]): boolean {
    const projected = project(camera, point);
    const onCanvas = projected && toWindow(camera, projected[0], projected[1]);
    if (!onCanvas) {
      return false;
    }
    const hit = this.find(meshes, camera, onCanvas[0], onCanvas[1]);
    const away = Math.hypot(point[0] - camera.eye[0], point[1] - camera.eye[1], point[2] - camera.eye[2]);
    return hit !== null && hit.distance < away - camera.range * OCCLUSION_MARGIN;
  }

  private drawPrimitive(primitive: GpuPrimitive): void {
    const { gl } = this;
    gl.bindVertexArray(primitive.vao);
    if (primitive.indexType === undefined) {
      gl.drawArrays(gl.TRIANGLES, 0, primitive.count);
    } else {
      gl.drawElements(gl.TRIANGLES, primitive.count, primitive.indexType, 0);
    }
  }

  // What casts a shadow: the meshes that are not mostly see-through, and the surfaces.
  private casters(instances: readonly Instance[], planes: readonly Plane[]): Caster[] {
    const { gl } = this;
    return [
      ...instances
        .filter(({ mesh }) => mesh.opacity >= 0.5)
        .map(({ world, primitive }) => ({
          key: `${primitive.count}:${world.join()}`,
          world,
          draw: () => this.drawPrimitive(primitive),
        })),
      ...planes.map(plane => ({
        key: plane.matrix.join(),
        world: plane.matrix,
        draw: () => {
          gl.bindVertexArray(this.planeQuad);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        },
      })),
    ];
  }

  // Draws the meshes. A still picture is refined frame by frame once nothing has changed for a moment: the result says whether
  // another frame is wanted.
  draw(meshes: readonly Mesh[], camera: Camera | undefined, options: DrawOptions = {}): boolean {
    const still =
      camera &&
      options.still &&
      (!options.moving || this.tracing) &&
      this.environment.present &&
      this.accumulation.possible;
    if (!camera || !still) {
      this.stillKey = '';
      this.drawFrame(meshes, camera, options, null, null);
      return false;
    }
    const now = performance.now();
    const key = this.viewKey(meshes, camera, options);
    if (key !== this.stillKey) {
      this.stillKey = key;
      this.stillTime = this.clock?.now() ?? now / 1000;
      this.settled = now + SETTLE_MS;
      this.accumulation.reset();
      this.drawFrame(meshes, camera, options, null, null);
      return true;
    }
    if (now < this.settled) {
      return true;
    }
    if (this.accumulation.count >= STILL_FRAMES) {
      return false;
    }
    const target = this.accumulation.begin();
    if (!target) {
      return false;
    }
    const index = this.accumulation.count + 1;
    const { gl } = this;
    const frame: StillFrame = {
      index,
      shift: [
        ((halton(index, 2) - 0.5) * 2) / gl.drawingBufferWidth,
        ((halton(index, 3) - 0.5) * 2) / gl.drawingBufferHeight,
      ],
      light: this.environment.pickLight(
        [(0.5 + index * R2[0]) % 1, (0.5 + index * R2[1]) % 1, halton(index, 5), halton(index, 7)],
        options.environmentTurn ?? 0,
      ),
    };
    // The scene is traced, path by path. Where that cannot be had, it is drawn as while it moves, light by light.
    const traced = this.traceFrame(meshes, camera, options, target, frame);
    const under = traced ? traced.under : this.drawFrame(meshes, camera, options, target, frame);
    // A traced sum is grainy for longer than one of plain frames.
    this.accumulation.add(index >= (traced ? STILL_SHOWN_FROM : STILL_SHOWN_FROM / 2), under);
    return this.accumulation.count < STILL_FRAMES;
  }

  // All that decides how a still picture looks, so a change starts it over.
  private viewKey(meshes: readonly Mesh[], camera: Camera, options: DrawOptions): string {
    const { gl } = this;
    return [
      camera.viewProjection.join(),
      gl.drawingBufferWidth,
      gl.drawingBufferHeight,
      JSON.stringify(meshes),
      JSON.stringify(options.lighting ?? null),
      (options.planes ?? []).map(plane => plane.matrix.join()).join(';'),
      options.shadows,
      options.grid,
      options.environmentTurn,
      options.exposure,
      JSON.stringify(options.haze ?? null),
      JSON.stringify(options.ground ?? null),
      this.generation,
      // Traced or not is another picture, so turning it on or off starts the still picture over.
      this.tracing,
    ].join('|');
  }

  // One frame: on the canvas, or into a target of a still picture with the camera shifted within a pixel and one light of the
  // environment. A ground with a color is not part of such a frame, as shadows darken it the way they darken the page, not the
  // way they take light away: what comes back draws it, for under the frames once they are added up.
  private drawFrame(
    meshes: readonly Mesh[],
    camera: Camera | undefined,
    options: DrawOptions,
    target: WebGLFramebuffer | null,
    still: StillFrame | null,
  ): (() => void) | null {
    const planes = options.planes ?? [];
    const lighting = options.lighting ?? lightingOf(DEFAULT_LIGHT);
    const { gl } = this;
    if (!target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    this.shadows.grain = still !== null;
    this.environmentShadows.grain = still !== null && this.plainShadows;
    const instances = this.instances(meshes);
    const measured = this.boxOf(instances, planes) ?? options.space;
    if (!camera || !measured) {
      return null;
    }
    const plain = camera;
    const { floor, wide, box } = this.standing(instances, measured, options);
    if (still) {
      const shift = windowMatrix(1, 1, still.shift[0], still.shift[1]);
      camera = { ...camera, viewProjection: multiply(shift, camera.viewProjection) };
    }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const casters = this.casters(instances, planes);
    const lightMatrix = options.shadows ? this.shadows.update(casters, box, lighting.direction) : identity();
    // While the picture moves, one large light stands for the environment, so its shadow already lies where the still picture puts it.
    const main = still || !this.plainShadows ? null : this.environment.mainLight(options.environmentTurn ?? 0);
    const environmentLight: EnvironmentLight =
      this.plainShadows && still?.light
        ? { mode: 2, direction: still.light.direction, color: still.light.color, ground: still.light.ground }
        : main
          ? { mode: 1, direction: main.direction, softness: main.size, strength: main.strength }
          : { mode: 0 };
    // Without the shadows of the environment the ground still has one: of the one large light, soft, pale and the same while the
    // picture moves and at rest, as it is read from a map and not from the picture.
    const plainLight = this.plainShadows ? null : this.environment.mainLight(options.environmentTurn ?? 0);
    const groundLight: EnvironmentLight = plainLight
      ? {
          mode: 1,
          direction: plainLight.direction,
          softness: Math.max(plainLight.size, 40),
          strength: PLAIN_GROUND_SHADE,
        }
      : environmentLight;
    const environmentMatrix =
      groundLight.mode === 0 ? identity() : this.environmentShadows.update(casters, box, groundLight.direction);
    const seeThrough = (instance: Instance) => isSeeThrough(instance);
    const solids = instances
      .filter(instance => !seeThrough(instance))
      .map(({ world, primitive }) => ({ world, draw: () => this.drawPrimitive(primitive) }));
    // The occlusion comes with an environment, as without one the light of the sky is too plain to need it.
    const occlusion =
      this.environment.present &&
      this.occlusion.draw(
        camera,
        solids,
        boxDiagonal(box) * 0.08,
        this.groundOf(box, floor, wide).matrix,
        still?.index ?? 0,
      );
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    // With an environment the sun is a disc, not a point, unless the document says how large it is.
    const softness = lighting.softness ?? (this.environment.present ? DEFAULT_SOFTNESS : 0);

    const { program, uniforms } = this.main;
    gl.useProgram(program);
    gl.uniformMatrix4fv(uniforms.uViewProjection, false, camera.viewProjection);
    gl.uniformMatrix4fv(uniforms.uLight, false, lightMatrix);
    gl.uniform3fv(uniforms.uEye, camera.eye);
    for (const { unit, sampler } of MAP_SLOTS) {
      gl.uniform1i(uniforms[sampler], unit);
    }
    this.shadows.bind(uniforms, softness);
    const skyLight = lighting.skyTint.map(value => value * lighting.ambient) as Vec3;
    this.bindEnvironmentShadow(uniforms, environmentLight, environmentMatrix, skyLight);
    gl.uniform1i(uniforms.uStill, still ? 1 : 0);
    // A light at a place casts no shadows: the shadow map is made for light from one side.
    gl.uniform1f(uniforms.uShadows, options.shadows && !lighting.point ? 1 : 0);
    gl.uniform3fv(uniforms.uKey, lighting.direction);
    gl.uniform4f(uniforms.uPoint, ...(lighting.point ?? [0, 0, 0]), lighting.point ? 1 : 0);
    gl.uniform3fv(uniforms.uSun, lighting.sun);
    const sides = sideLights(lighting);
    gl.uniform3fv(uniforms.uSideDirection, sides.directions);
    gl.uniform3fv(uniforms.uSide, sides.lights);
    gl.uniform3fv(uniforms.uGlare, lighting.glare);
    gl.uniform3fv(uniforms.uSky, lighting.sky);
    gl.uniform3fv(uniforms.uFloor, lighting.floor);
    gl.uniform1f(uniforms.uFill, this.environment.present ? 0 : lighting.fill);
    const exposure = this.environment.present ? ENVIRONMENT_EXPOSURE : PLAIN_EXPOSURE;
    gl.uniform1f(uniforms.uExposure, exposure * 2 ** (options.exposure ?? 0));
    const haze = hazeOf(options.haze, camera.eye, box);
    gl.uniform4f(uniforms.uHaze, ...haze.color, haze.amount);
    gl.uniform2f(uniforms.uHazeRange, haze.near, haze.far);
    this.environment.bind(uniforms, options.environmentTurn ?? 0, skyLight);
    this.occlusion.bind(uniforms, occlusion);

    const opaque = instances.filter(instance => !seeThrough(instance));
    const groundColor = colorOf(options.ground?.color)?.map(value => value ** (1 / 2.2));
    const reflection = options.ground?.reflection ?? 0;
    // Sets the program of the ground up for one of its two passes: the ground itself, or the shadows and the grid on it.
    const prepareGround = () => {
      const shadow = {
        strength: options.shadows ? lighting.groundShadow : 0,
        darkness: this.groundDarkness(lighting),
        softness,
      };
      this.drawGround(camera, lightMatrix, box, floor, shadow, options.grid ?? false, wide, occlusion);
      this.bindEnvironmentShadow(this.ground.uniforms, groundLight, environmentMatrix, skyLight);
      gl.uniform1i(this.ground.uniforms.uStill, still ? 1 : 0);
      gl.uniform1i(this.ground.uniforms.uBasePass, 0);
      // How dark the ground gets toward what stands on it. Without the shadows of the environment this is the one shadow there
      // is, light, and the same while the picture moves and at rest.
      gl.uniform1f(this.ground.uniforms.uContact, this.plainShadows ? (still ? 0.75 : 0.25) : 0);
    };
    if (groundColor && !still) {
      this.drawGroundBase(camera, box, floor, wide, groundColor);
      gl.useProgram(program);
      // The ground took the picture of the occlusion away from where the meshes read it.
      this.occlusion.bind(uniforms, occlusion);
    }
    if (reflection > 0) {
      // The rougher the ground, the nearer to it the reflection ends.
      const roughness = options.ground?.roughness ?? 0;
      const reach = roughness > 0 ? boxDiagonal(box) * (0.08 + 0.9 * (1 - roughness) ** 2) : 1e9;
      this.drawReflection(opaque, floor, [reflection, reach], lightMatrix, environmentMatrix);
      this.occlusion.bind(uniforms, occlusion);
    }
    this.drawInstances(opaque);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (options.shadows || options.grid || occlusion || groundLight.mode !== 0) {
      prepareGround();
      this.drawGroundQuad();
    }
    this.drawPlanes(camera, planes, still !== null, still ? this.stillTime : undefined);
    gl.useProgram(program);
    // What is seen through lies over what the occlusion was worked out for, so it takes none.
    this.occlusion.bind(uniforms, false);
    gl.depthMask(false);
    this.drawInstances(instances.filter(seeThrough));
    gl.depthMask(true);
    this.drawGlow(camera, lighting);
    gl.bindVertexArray(null);
    return groundColor && still ? () => this.drawGroundBase(plain, box, floor, wide, groundColor) : null;
  }

  // The shine of a light at a place: a disc that faces the eye, added to what is drawn, behind what stands before the light.
  private drawGlow(camera: Camera, lighting: Lighting): void {
    const { point, glow } = lighting;
    if (!point || !glow) {
      return;
    }
    const { gl } = this;
    const [fx, fy, fz] = normalize([point[0] - camera.eye[0], point[1] - camera.eye[1], point[2] - camera.eye[2]]);
    // Straight from above there is no side to the eye's up, so any side does.
    const flat = Math.hypot(fx, fz) < 0.0001;
    const right = flat ? ([1, 0, 0] as Vec3) : normalize([-fz, 0, fx]);
    const up: Vec3 = [right[1] * fz - right[2] * fy, right[2] * fx - right[0] * fz, right[0] * fy - right[1] * fx];
    const at = (name: string) => gl.getUniformLocation(this.glow, name);
    gl.useProgram(this.glow);
    gl.uniformMatrix4fv(at('uViewProjection'), false, camera.viewProjection);
    gl.uniform3fv(at('uCenter'), point);
    gl.uniform3fv(
      at('uRight'),
      right.map(value => value * glow.size),
    );
    gl.uniform3fv(
      at('uUp'),
      up.map(value => value * glow.size),
    );
    gl.uniform3fv(at('uColor'), glow.color);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.bindVertexArray(this.planeQuad);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(true);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // A frame of a still picture by following paths of light, for a scene in an environment. Null when it cannot be had, and the
  // frame is drawn the other way.
  private traceFrame(
    meshes: readonly Mesh[],
    camera: Camera,
    options: DrawOptions,
    target: WebGLFramebuffer,
    still: StillFrame,
  ): { under: (() => void) | null } | null {
    const picture = this.environment.picture;
    const light = still.light;
    const instances = this.instances(meshes);
    const seeThrough = instances.some(isSeeThrough);
    const planes = options.planes ?? [];
    const measured = this.boxOf(instances, planes);
    if (!this.tracing || !picture || !light || !measured || !this.tracer.possible) {
      return null;
    }
    const { gl } = this;
    const { floor, wide, box } = this.standing(instances, measured, options);
    const lighting = options.lighting ?? lightingOf(DEFAULT_LIGHT);
    // The tracer knows a sun far away; a light at a place is drawn the plain way.
    if (lighting.point) {
      return null;
    }
    const key = `${this.generation}|${instances
      .map(({ mesh, primitive, world }) =>
        [
          primitive.count,
          world.join(),
          mesh.color,
          mesh.metallic,
          mesh.roughness,
          mesh.opacity,
          mesh.transmission,
          mesh.ior,
        ].join(':'),
      )
      .join('|')}|${planes.map(plane => plane.matrix.join()).join('|')}`;
    this.tracer.load(key, () => [
      ...instances.map(instance => this.tracePart(instance)),
      ...planes.map(plane => this.tracePlane(plane)),
    ]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.accumulation.takeGuides();
    const shift = windowMatrix(1, 1, still.shift[0], still.shift[1]);
    const ground = this.groundOf(box, floor, wide);
    const groundColor = colorOf(options.ground?.color);
    const softness = lighting.softness ?? DEFAULT_SOFTNESS;
    const shifted = { ...camera, viewProjection: multiply(shift, camera.viewProjection) };
    this.tracer.draw({
      camera: shifted,
      seed: still.index,
      exposure: ENVIRONMENT_EXPOSURE * 2 ** (options.exposure ?? 0),
      lift: boxDiagonal(box) * 1e-4,
      haze: hazeOf(options.haze, camera.eye, box),
      seeThrough,
      environment: {
        ...picture,
        turn: options.environmentTurn ?? 0,
        strength: lighting.skyTint.map(value => value * lighting.ambient) as Vec3,
        // A light is picked as often as it is bright, so its color holds all the light of the sky, over pi.
        total: (0.2126 * light.color[0] + 0.7152 * light.color[1] + 0.0722 * light.color[2]) * Math.PI,
        direction: light.direction,
        light: light.color.map((value, axis) => value * Math.PI * lighting.ambient * lighting.skyTint[axis]) as Vec3,
      },
      sides: sideLights(lighting),
      sun: {
        direction: lighting.direction,
        light: lighting.sun,
        size: Math.tan((Math.max(0, softness) * Math.PI) / 360),
        shadows: options.shadows ?? false,
      },
      ground: {
        floor,
        reflection: options.ground?.reflection ?? 0,
        roughness: options.ground?.roughness ?? 0,
        color: groundColor ?? PAGE_COLOR,
        environmentShadow: light.ground,
        sunShadow: options.shadows ? lighting.groundShadow * this.groundDarkness(lighting) : 0,
        center: ground.center,
        fade: ground.fade,
      },
    });
    if (options.grid) {
      // The grid goes over the frame as while the picture moves, behind what the frame says is nearer.
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthFunc(gl.LEQUAL);
      this.drawGround(shifted, identity(), box, floor, { strength: 0, darkness: 0, softness: 0 }, true, wide, false);
      this.bindEnvironmentShadow(this.ground.uniforms, { mode: 0 }, identity(), [0, 0, 0]);
      gl.uniform1i(this.ground.uniforms.uStill, 1);
      gl.uniform1i(this.ground.uniforms.uBasePass, 0);
      this.drawGroundQuad();
      gl.disable(gl.BLEND);
    }
    if (planes.length > 0) {
      // The drawings of the surfaces go over the shown picture as while it moves: not shaken, not among the light, as sharp
      // and with the colors they have on the screen.
      this.accumulation.drawOver(() => {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        this.drawPlanes(camera, planes, false, this.stillTime);
        gl.disable(gl.BLEND);
      });
    }
    const shown = groundColor?.map(value => value ** (1 / 2.2));
    return { under: shown ? () => this.drawGroundBase(camera, box, floor, wide, shown) : null };
  }

  private tracePart({ mesh, primitive, world }: Instance): TracePart {
    const { source, textures } = primitive;
    const { material } = source;
    const [r, g, b] = colorOf(mesh.color) ?? material.baseColor;
    // What the document says about a surface counts over the picture of the file.
    const overruled = mesh.metallic !== undefined || mesh.roughness !== undefined;
    const maps: TracePart['maps'] = {};
    for (const name of ['base', 'emissive', 'surface', 'normal'] as TraceMapName[]) {
      const texture = name === 'surface' && overruled ? undefined : textures[name];
      const size = texture && this.textureSizes.get(texture);
      if (texture && size) {
        maps[name] = { texture, width: size[0], height: size[1] };
      }
    }
    return {
      world,
      positions: source.positions,
      normals: source.normals,
      uvs: source.uvs,
      indices: source.indices,
      // Only a material that is meant to be seen through is: the alpha of others means nothing.
      base: [r, g, b, mesh.opacity * (material.blend ? material.baseColor[3] : 1)],
      metallic: mesh.metallic ?? material.metallic,
      roughness: mesh.roughness ?? material.roughness,
      emissive: material.emissive,
      normalScale: material.normalScale,
      transmission: transmissionOf({ mesh, primitive, world }),
      ior: mesh.ior ?? material.ior,
      maps,
    };
  }

  // A flat surface for the tracer: a square with the drawing of its layers, one over the other.
  private tracePlane(plane: Plane): TracePart {
    const { gl } = this;
    return {
      ...SQUARE,
      world: plane.matrix,
      base: [1, 1, 1, 1],
      metallic: 0,
      roughness: 1,
      emissive: [0, 0, 0],
      normalScale: 1,
      transmission: 0,
      ior: 1.5,
      maps: {},
      paint: () => {
        gl.useProgram(this.picture);
        gl.uniformMatrix4fv(this.mvpLocations.get(this.picture) ?? null, false, identity());
        gl.uniform1i(this.pictureSampler, 0);
        gl.uniform1i(this.pictureStill, 0);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(this.planeQuad);
        gl.activeTexture(gl.TEXTURE0);
        for (const layer of plane.layers) {
          if ('texture' in layer) {
            gl.bindTexture(gl.TEXTURE_2D, layer.texture);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
          }
        }
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
      },
    };
  }

  // The ground itself, when it has a color: in the colors of the screen, under what it reflects and the shadows on it.
  private drawGroundBase(camera: Camera, box: Box, floor: number, wide: boolean, color: readonly number[]): void {
    const { gl } = this;
    const { uniforms } = this.ground;
    this.drawGround(camera, identity(), box, floor, { strength: 0, darkness: 0, softness: 0 }, false, wide, false);
    this.bindEnvironmentShadow(uniforms, { mode: 0 }, identity(), [0, 0, 0]);
    gl.uniform1i(uniforms.uStill, 0);
    gl.uniform1i(uniforms.uBasePass, 1);
    gl.uniform3fv(uniforms.uGroundColor, color);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.drawGroundQuad();
    gl.disable(gl.BLEND);
  }

  // The layers of a surface lie in one plane, so each is pulled a little toward the camera over the one before.
  private drawPlanes(camera: Camera, planes: readonly Plane[], still: boolean, time?: number): void {
    const { gl } = this;
    gl.bindVertexArray(this.planeQuad);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.activeTexture(gl.TEXTURE0);
    for (const plane of planes) {
      plane.layers.forEach((layer, index) => {
        gl.polygonOffset(-index - 1, -index - 1);
        const isShader = 'rect' in layer;
        const program = isShader ? layer.program : this.picture;
        let matrix = plane.matrix;
        if (isShader) {
          const [left, top, width, height] = layer.rect;
          matrix = multiply(matrix, windowMatrix(width, height, left * 2 + width - 1, 1 - top * 2 - height));
        }
        gl.useProgram(program);
        gl.uniformMatrix4fv(this.mvpLocations.get(program) ?? null, false, multiply(camera.viewProjection, matrix));
        if (isShader) {
          layer.upload(time);
        } else {
          gl.bindTexture(gl.TEXTURE_2D, layer.texture);
          gl.uniform1i(this.pictureSampler, 0);
          gl.uniform1i(this.pictureStill, still ? 1 : 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindVertexArray(null);
  }

  // How dark a shadow on the page is. With an environment it is the share of the sun in the light a surface facing up gets, so it
  // matches the shadows on the meshes; without one it is a light grey.
  private groundDarkness(lighting: Lighting): number {
    if (!this.environment.present) {
      return PLAIN_GROUND_SHADOW;
    }
    const [r, g, b] = lighting.sun;
    const sun = ((0.2126 * r + 0.7152 * g + 0.0722 * b) * Math.max(0, lighting.direction[1])) / Math.PI;
    const around = this.environment.fromAbove * lighting.ambient;
    return Math.min(0.85, sun / Math.max(sun + around, 1e-4));
  }

  // The ground under the meshes, as far as its shadow or its grid reach.
  private groundOf(
    box: Box,
    floor: number,
    wide: boolean,
  ): { center: Vec3; fade: number; reach: number; matrix: Mat4 } {
    const middle = boxCenter(box);
    const center: Vec3 = [middle[0], floor, middle[2]];
    const diagonal = Math.max(boxDiagonal(box), 1e-3);
    const fade = diagonal * 1.4;
    // The grid reaches further than the shadow and fades out, so it seems to go on.
    const reach = wide ? diagonal * 3 : fade;
    return { center, fade, reach, matrix: modelMatrix(center, [0, 0, 0], [reach, 1, reach]) };
  }

  private drawGround(
    camera: Camera,
    lightMatrix: Mat4,
    box: Box,
    floor: number,
    shadow: { strength: number; darkness: number; softness: number },
    grid: boolean,
    wide: boolean,
    occlusion: boolean,
  ): void {
    const { gl } = this;
    const { program, uniforms } = this.ground;
    const diagonal = Math.max(boxDiagonal(box), 1e-3);
    const { center, fade, reach, matrix } = this.groundOf(box, floor, wide);
    gl.useProgram(program);
    this.occlusion.bind(uniforms, occlusion);
    this.shadows.bind(uniforms, shadow.softness);
    gl.uniformMatrix4fv(uniforms.uViewProjection, false, camera.viewProjection);
    gl.uniformMatrix4fv(uniforms.uLight, false, lightMatrix);
    gl.uniformMatrix4fv(uniforms.uModel, false, matrix);
    gl.uniform3fv(uniforms.uCenter, center);
    gl.uniform1f(uniforms.uFade, fade);
    gl.uniform1f(uniforms.uStrength, shadow.strength);
    gl.uniform1f(uniforms.uDarkness, shadow.darkness);
    gl.uniform1f(uniforms.uGrid, grid ? 1 : 0);
    gl.uniform1f(uniforms.uCell, 10 ** Math.floor(Math.log10(diagonal / 4)));
    gl.uniform1f(uniforms.uReach, reach);
    gl.uniformMatrix4fv(uniforms.uStage, false, camera.stage);
  }

  private drawGroundQuad(): void {
    const { gl } = this;
    gl.depthMask(false);
    gl.bindVertexArray(this.groundQuad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
  }

  // The map of the light of the environment that a frame shows. Its samplers are always set, as two of another type may not share a
  // unit, even when nothing is read.
  private bindEnvironmentShadow(
    uniforms: Program['uniforms'],
    light: EnvironmentLight,
    matrix: Mat4,
    strength: Vec3,
  ): void {
    const { gl } = this;
    this.environmentShadows.bind(uniforms, light.mode === 1 ? light.softness : 0);
    gl.uniform1i(uniforms.uEnvMode, light.mode);
    gl.uniform3fv(uniforms.uEnvDirection, light.mode === 0 ? [0, 1, 0] : light.direction);
    gl.uniformMatrix4fv(uniforms.uEnvLight, false, matrix);
    if (light.mode === 2) {
      gl.uniform3fv(
        uniforms.uEnvLightColor,
        light.color.map((value, axis) => value * strength[axis]),
      );
      gl.uniform1f(uniforms.uEnvGround, light.ground);
    } else if (light.mode === 1) {
      gl.uniform1f(uniforms.uEnvGround, light.strength);
    }
  }

  // What the ground reflects: the solid meshes again, turned over at the ground, as strong as the ground reflects. Each pixel
  // takes the nearest of them once, so they are drawn for their depth first and for their color after.
  private drawReflection(
    instances: readonly Instance[],
    floor: number,
    [strength, reach]: readonly [number, number],
    lightMatrix: Mat4,
    environmentMatrix: Mat4,
  ): void {
    const { gl } = this;
    const { uniforms } = this.main;
    const mirror = modelMatrix([0, 2 * floor, 0], [0, 0, 0], [1, -1, 1]);
    // What is turned over lies where the maps of the lights have nothing, so they are asked for where it came from.
    gl.uniformMatrix4fv(uniforms.uLight, false, multiply(lightMatrix, mirror));
    gl.uniformMatrix4fv(uniforms.uEnvLight, false, multiply(environmentMatrix, mirror));
    this.occlusion.bind(uniforms, false);
    gl.colorMask(false, false, false, false);
    this.drawInstances(instances, mirror);
    gl.colorMask(true, true, true, true);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3f(uniforms.uMirror, floor, reach, strength);
    this.drawInstances(instances, mirror);
    gl.uniform3f(uniforms.uMirror, 0, 0, 0);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms.uLight, false, lightMatrix);
    gl.uniformMatrix4fv(uniforms.uEnvLight, false, environmentMatrix);
  }

  private drawInstances(instances: readonly Instance[], mirror?: Mat4): void {
    const { gl } = this;
    const { uniforms } = this.main;
    for (const instance of instances) {
      const { mesh, primitive, world: placed } = instance;
      const world = mirror ? multiply(mirror, placed) : placed;
      const { material } = primitive.source;
      const clear = 1 - 0.75 * transmissionOf(instance);
      gl.uniformMatrix4fv(uniforms.uModel, false, world);
      gl.uniformMatrix3fv(uniforms.uNormal, false, normalMatrix(world));
      const [r, g, b] = colorOf(mesh.color) ?? material.baseColor;
      gl.uniform4f(uniforms.uBase, r, g, b, material.baseColor[3] * mesh.opacity * clear);
      gl.uniform1f(uniforms.uMetallic, mesh.metallic ?? material.metallic);
      gl.uniform1f(uniforms.uRoughness, mesh.roughness ?? material.roughness);
      gl.uniform1f(uniforms.uNormalScale, material.normalScale);
      gl.uniform1f(uniforms.uOcclusionStrength, material.occlusionStrength);
      gl.uniform3fv(uniforms.uEmissive, material.emissive);
      for (const { name, unit, has } of MAP_SLOTS) {
        // What the document says about a surface counts over the picture of the file.
        const overruled = name === 'surface' && (mesh.metallic !== undefined || mesh.roughness !== undefined);
        const texture = overruled ? undefined : primitive.textures[name];
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture ?? null);
        gl.uniform1i(uniforms[has], texture ? 1 : 0);
      }
      gl.activeTexture(gl.TEXTURE0);
      this.drawPrimitive(primitive);
    }
  }

  destroy(): void {
    const { gl } = this;
    for (const primitives of this.assets.values()) {
      for (const primitive of primitives) {
        gl.deleteVertexArray(primitive.vao);
        for (const buffer of primitive.buffers) {
          gl.deleteBuffer(buffer);
        }
        for (const texture of Object.values(primitive.textures)) {
          gl.deleteTexture(texture);
        }
      }
    }
    this.assets.clear();
    this.probe.destroy();
    for (const texture of this.planeTextures) {
      gl.deleteTexture(texture);
    }
    this.planeTextures.clear();
    for (const program of this.planePrograms.values()) {
      gl.deleteProgram(program);
    }
    gl.deleteVertexArray(this.planeQuad);
    gl.deleteProgram(this.glow);
    gl.deleteBuffer(this.planeBuffer);
    this.shadows.destroy();
    this.environmentShadows.destroy();
    this.accumulation.destroy();
    this.tracer.destroy();
    this.environment.destroy();
    this.occlusion.destroy();
    gl.deleteVertexArray(this.groundQuad);
    gl.deleteBuffer(this.groundBuffer);
    for (const { program } of [this.main, this.ground]) {
      gl.deleteProgram(program);
    }
  }
}
