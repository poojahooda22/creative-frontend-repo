import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { rgb, scaleRgb, type Rgb } from './util'
import solidVert from '../shaders/solid.vert'
import solidFrag from '../shaders/solid.frag'
import streakVert from '../shaders/streak.vert'
import streakFrag from '../shaders/streak.frag'
import ringVert from '../shaders/ring.vert'
import ringFrag from '../shaders/ring.frag'
import floorVert from '../shaders/floor.vert'
import floorFrag from '../shaders/floor.frag'

/** The poster is designed on this grid; the canvas can be any multiple of it. */
export const DESIGN_W = 720
export const DESIGN_H = 1080

const VIEW_HEIGHT = 9.6 // world units from the top of the poster to the bottom
const AZIMUTH = (20 * Math.PI) / 180
const ELEVATION = (44 * Math.PI) / 180
const ORIGIN_Y = 0.484 // where the floor's centre sits, as a share of the poster height: it puts the slab's middle halfway between the two rules
const MASK_EXTENT = 2.6 // the logo mask and shadow cover [-extent, extent] on x and z
const MASK_SIZE = 384

type Vec3 = [number, number, number]

interface Disposable {
  dispose(): void
}

/** One WebGL renderer and one fixed isometric camera, shared by every card. */
export class World {
  readonly renderer: THREE.WebGLRenderer
  readonly camera: THREE.OrthographicCamera
  /** Unit vector from the scene toward the camera. */
  readonly view = new THREE.Vector3()
  private readonly probe = new THREE.Vector3()
  private readonly origin: [number, number]
  private readonly axisX: [number, number]
  private readonly axisY: [number, number]
  private readonly axisZ: [number, number]

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true })
    this.renderer.setClearColor(0x000000, 0)
    const halfH = VIEW_HEIGHT / 2
    const halfW = (halfH * DESIGN_W) / DESIGN_H
    this.camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 200)
    this.view.set(Math.sin(AZIMUTH) * Math.cos(ELEVATION), Math.sin(ELEVATION), Math.cos(AZIMUTH) * Math.cos(ELEVATION))
    this.camera.position.copy(this.view).multiplyScalar(60)
    this.camera.lookAt(0, 0, 0)
    this.camera.translateY((ORIGIN_Y - 0.5) * VIEW_HEIGHT)
    this.camera.updateMatrixWorld(true)

    // The camera never moves, so projection is one affine map; measure it once.
    this.origin = this.measure(0, 0, 0)
    const at = (x: number, y: number, z: number): [number, number] => {
      const p = this.measure(x, y, z)
      return [p[0] - this.origin[0], p[1] - this.origin[1]]
    }
    this.axisX = at(1, 0, 0)
    this.axisY = at(0, 1, 0)
    this.axisZ = at(0, 0, 1)
  }

  private measure(x: number, y: number, z: number): [number, number] {
    this.probe.set(x, y, z).project(this.camera)
    return [(this.probe.x * 0.5 + 0.5) * DESIGN_W, (-this.probe.y * 0.5 + 0.5) * DESIGN_H]
  }

  /** World point to poster design pixels. */
  project(x: number, y: number, z: number): [number, number] {
    return [
      this.origin[0] + x * this.axisX[0] + y * this.axisY[0] + z * this.axisZ[0],
      this.origin[1] + x * this.axisX[1] + y * this.axisY[1] + z * this.axisZ[1],
    ]
  }

  /** The point on the plane y = height that shows at a design pixel. */
  unproject(px: number, py: number, height = 0): [number, number] {
    const dx = px - this.origin[0] - height * this.axisY[0]
    const dy = py - this.origin[1] - height * this.axisY[1]
    const det = this.axisX[0] * this.axisZ[1] - this.axisZ[0] * this.axisX[1]
    return [(dx * this.axisZ[1] - this.axisZ[0] * dy) / det, (this.axisX[0] * dy - dx * this.axisX[1]) / det]
  }

  /** The point at depth z that shows at a design pixel: returns its x and its height. */
  place(px: number, py: number, z: number): [number, number] {
    const dx = px - this.origin[0] - z * this.axisZ[0]
    const dy = py - this.origin[1] - z * this.axisZ[1]
    const det = this.axisX[0] * this.axisY[1] - this.axisY[0] * this.axisX[1]
    return [(dx * this.axisY[1] - this.axisY[0] * dy) / det, (this.axisX[0] * dy - dx * this.axisX[1]) / det]
  }

  /** Design pixels one world unit of height covers on screen. */
  get rise(): number {
    return -this.axisY[1]
  }

  /** How much a circle lying on the floor is flattened on screen: its height over its width. */
  get squash(): number {
    return Math.sin(ELEVATION)
  }

  setSize(width: number, height: number): void {
    // Assigning a canvas its own size still throws the drawing buffer away, so only do it on a real change.
    const canvas = this.renderer.domElement
    if (canvas.width === width && canvas.height === height) return
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(width, height, false)
  }

  render(scene: THREE.Scene): void {
    this.renderer.render(scene, this.camera)
  }

  dispose(): void {
    this.renderer.dispose()
  }
}

function instancedMaterial(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

/** A fixed-capacity set of instances that a card refills every frame. */
abstract class Pool implements Disposable {
  readonly mesh: THREE.Mesh
  protected readonly geometry: THREE.InstancedBufferGeometry
  protected readonly material: THREE.ShaderMaterial
  protected count = 0
  private readonly capacity: number
  private readonly attributes: THREE.InstancedBufferAttribute[] = []

  constructor(base: THREE.BufferGeometry, material: THREE.ShaderMaterial, capacity: number, layout: Record<string, number>) {
    this.capacity = capacity
    this.material = material
    this.geometry = new THREE.InstancedBufferGeometry()
    this.geometry.index = base.index
    for (const name of ['position', 'normal', 'uv']) {
      const attribute = base.getAttribute(name)
      if (attribute) this.geometry.setAttribute(name, attribute)
    }
    for (const [name, size] of Object.entries(layout)) {
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size)
      attribute.setUsage(THREE.DynamicDrawUsage)
      this.geometry.setAttribute(name, attribute)
      this.attributes.push(attribute)
    }
    this.mesh = new THREE.Mesh(this.geometry, material)
    this.mesh.frustumCulled = false
  }

  begin(): void {
    this.count = 0
  }

  end(): void {
    this.geometry.instanceCount = this.count
    for (const attribute of this.attributes) attribute.needsUpdate = true
  }

  protected slot(): number {
    if (this.count >= this.capacity) throw new Error(`pool is full (${this.capacity} instances)`)
    return this.count++
  }

  protected write(name: string, index: number, values: readonly number[]): void {
    const attribute = this.geometry.getAttribute(name) as THREE.InstancedBufferAttribute
    attribute.array.set(values, index * attribute.itemSize)
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}

export type StreakKind = 'comet' | 'bar' | 'dart'
const STREAK_KINDS: Record<StreakKind, number> = { comet: 0, bar: 1, dart: 2 }

/** Drops in flight. */
export class Streaks extends Pool {
  constructor(world: World, capacity: number) {
    const base = new THREE.PlaneGeometry(1, 1)
    base.translate(0, 0.5, 0)
    super(base, instancedMaterial(streakVert, streakFrag, { uView: { value: world.view } }), capacity, { aHead: 3, aTail: 3, aStyle: 4, aColor: 3 })
    this.mesh.renderOrder = 3
  }

  /** `tail` is the vector from the head to the far end of the streak. */
  add(head: Vec3, tail: Vec3, width: number, color: Rgb, alpha: number, kind: StreakKind = 'comet'): void {
    if (alpha <= 0.003) return
    const i = this.slot()
    this.write('aHead', i, head)
    this.write('aTail', i, tail)
    this.write('aStyle', i, [width, alpha, STREAK_KINDS[kind], 0])
    this.write('aColor', i, color)
  }
}

export type MarkKind = 'ring' | 'cross'
const MARK_KINDS: Record<MarkKind, number> = { ring: 0, cross: 1 }

/** Marks that lie flat on the floor or on the slab's top. */
export class Marks extends Pool {
  constructor(capacity: number) {
    super(new THREE.PlaneGeometry(1, 1), instancedMaterial(ringVert, ringFrag, {}), capacity, { aCenter: 3, aRing: 4, aColor: 3 })
    this.mesh.renderOrder = 2
  }

  add(center: Vec3, radius: number, width: number, color: Rgb, alpha: number, kind: MarkKind = 'ring'): void {
    if (alpha <= 0.003 || radius <= 0) return
    const i = this.slot()
    this.write('aCenter', i, center)
    this.write('aRing', i, [radius, width, alpha, MARK_KINDS[kind]])
    this.write('aColor', i, color)
  }
}

/** Solid boxes that stand on their base: bars, tiles, frame edges. */
export class Boxes extends Pool {
  constructor(capacity: number) {
    const base = new THREE.BoxGeometry(1, 1, 1)
    base.translate(0, 0.5, 0)
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: solidVert,
      fragmentShader: solidFrag,
      defines: { BOXES: '' },
      uniforms: { uTint: { value: new THREE.Vector3() }, uTintAmount: { value: 0 }, uOpacity: { value: 1 } },
      transparent: true,
    })
    super(base, material, capacity, { aOffset: 3, aScale: 3, aTop: 3, aAlpha: 1 })
    this.mesh.renderOrder = 1
  }

  /** `base` is the centre of the box's bottom face. */
  add(base: Vec3, size: Vec3, top: Rgb, alpha = 1): void {
    if (alpha <= 0.003 || size[1] <= 0) return
    const i = this.slot()
    this.write('aOffset', i, base)
    this.write('aScale', i, size)
    this.write('aTop', i, top)
    this.write('aAlpha', i, [alpha])
  }
}

export interface LogoPart {
  /** SVG path data in the spec's viewBox. */
  d: string
  top: string
  front?: string
  right?: string
  /** Extra height, so a part that overlaps another sits on top of it. */
  lift?: number
}

export interface LogoSpec {
  parts: LogoPart[]
  /** World size of the logo's longer side. */
  size?: number
  depth?: number
  /** Height of the slab's underside above the floor. */
  y?: number
}

export interface Hole {
  x: number
  z: number
  radius: number
}

/** An extruded logo lying flat, reading left to right along world x. */
export class Logo implements Disposable {
  readonly group = new THREE.Group()
  readonly depth: number
  readonly baseY: number
  readonly holes: Hole[] = []
  /** Half-size of the logo on x and z. */
  readonly half: [number, number]
  readonly shadow: THREE.CanvasTexture
  private readonly materials: THREE.ShaderMaterial[] = []
  private readonly geometries: THREE.BufferGeometry[] = []
  private readonly mask: Uint8ClampedArray

  constructor(spec: LogoSpec) {
    this.depth = spec.depth ?? 0.46
    this.baseY = spec.y ?? 0
    this.group.position.y = this.baseY
    const size = spec.size ?? 2.7
    const loader = new SVGLoader()
    const parsed = spec.parts.map((part) => {
      const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${part.d}"/></svg>`)
      return data.paths.flatMap((path) => SVGLoader.createShapes(path))
    })

    const box = new THREE.Box2()
    for (const shapes of parsed) for (const shape of shapes) for (const point of shape.getPoints(8)) box.expandByPoint(point)
    const center = box.getCenter(new THREE.Vector2())
    const extent = box.getSize(new THREE.Vector2())
    const scale = size / Math.max(extent.x, extent.y)
    this.half = [(extent.x * scale) / 2, (extent.y * scale) / 2]

    const openings: THREE.Vector2[][] = []
    parsed.forEach((shapes, index) => {
      const part = spec.parts[index]
      const depth = this.depth + (part.lift ?? 0)
      const extruded = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 28 })
      // SVG x stays world x, SVG y (down the page) becomes world z (toward the viewer), and the extrusion stands up.
      extruded.translate(-center.x, -center.y, 0)
      extruded.scale(scale, scale, 1)
      extruded.rotateX(Math.PI / 2)
      extruded.translate(0, depth, 0)
      // Curved walls shade smoothly; corners sharper than 40 degrees stay hard.
      const geometry = toCreasedNormals(extruded, (40 * Math.PI) / 180)
      extruded.dispose()
      const top = rgb(part.top)
      const material = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: solidVert,
        fragmentShader: solidFrag,
        uniforms: {
          uTop: { value: new THREE.Vector3(...top) },
          uFront: { value: new THREE.Vector3(...(part.front ? rgb(part.front) : scaleRgb(top, 0.74))) },
          uRight: { value: new THREE.Vector3(...(part.right ? rgb(part.right) : scaleRgb(top, 0.54))) },
          uDepth: { value: depth },
          uTint: { value: new THREE.Vector3() },
          uTintAmount: { value: 0 },
          uOpacity: { value: 1 },
        },
        side: THREE.DoubleSide,
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.renderOrder = 1
      this.group.add(mesh)
      this.geometries.push(geometry)
      this.materials.push(material)
      for (const shape of shapes) {
        for (const hole of shape.holes) {
          const points = hole.getPoints(14)
          const middle = points.reduce((sum, p) => sum.add(p), new THREE.Vector2()).divideScalar(points.length)
          const radius = points.reduce((sum, p) => sum + p.distanceTo(middle), 0) / points.length
          this.holes.push({ x: (middle.x - center.x) * scale, z: (middle.y - center.y) * scale, radius: radius * scale })
          openings.push(points)
        }
      }
    })
    this.holes.sort((a, b) => a.x - b.x)

    // A top-down picture of the logo: the test for "does this drop land on the slab", and the shadow.
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = MASK_SIZE
    const g = canvas.getContext('2d', { willReadFrequently: true })
    if (!g) throw new Error('Logo: no 2D context for the mask')
    const perUnit = MASK_SIZE / (2 * MASK_EXTENT)
    g.fillStyle = '#000'
    g.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    g.setTransform(scale * perUnit, 0, 0, scale * perUnit, MASK_SIZE / 2 - center.x * scale * perUnit, MASK_SIZE / 2 - center.y * scale * perUnit)
    g.fillStyle = '#fff'
    for (const part of spec.parts) g.fill(new Path2D(part.d))
    this.mask = g.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data

    const soft = document.createElement('canvas')
    soft.width = soft.height = MASK_SIZE
    const blur = soft.getContext('2d')
    if (!blur) throw new Error('Logo: no 2D context for the shadow')
    blur.fillStyle = '#000'
    blur.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    blur.filter = `blur(${Math.round((0.2 + this.baseY * 0.16) * perUnit)}px)`
    blur.drawImage(canvas, 0, 0)

    // The same texture carries a second picture in its green channel: the floor seen through the
    // logo's openings, so a card can darken those into wells.
    const wells = document.createElement('canvas')
    wells.width = wells.height = MASK_SIZE
    const w = wells.getContext('2d')
    if (!w) throw new Error('Logo: no 2D context for the openings')
    w.fillStyle = '#000'
    w.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    w.setTransform(g.getTransform())
    w.fillStyle = '#fff'
    w.strokeStyle = '#fff'
    // A few pixels wider than the opening, so no sliver of floor shows at the foot of its walls.
    w.lineWidth = 5 / (scale * perUnit)
    for (const points of openings) {
      w.beginPath()
      points.forEach((point, i) => (i ? w.lineTo(point.x, point.y) : w.moveTo(point.x, point.y)))
      w.closePath()
      w.fill()
      w.stroke()
    }
    const shade = blur.getImageData(0, 0, MASK_SIZE, MASK_SIZE)
    const open = w.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data
    for (let i = 0; i < shade.data.length; i += 4) {
      shade.data[i + 1] = open[i]
      shade.data[i + 2] = 0
    }
    blur.putImageData(shade, 0, 0)
    this.shadow = new THREE.CanvasTexture(soft)
    this.shadow.flipY = false
    this.shadow.minFilter = THREE.LinearFilter
    this.shadow.generateMipmaps = false
  }

  get topY(): number {
    return this.baseY + this.depth
  }

  /** Is the point (x, z) under the logo's outline? */
  inside(x: number, z: number): boolean {
    const u = Math.floor((x / (2 * MASK_EXTENT) + 0.5) * MASK_SIZE)
    const v = Math.floor((z / (2 * MASK_EXTENT) + 0.5) * MASK_SIZE)
    if (u < 0 || v < 0 || u >= MASK_SIZE || v >= MASK_SIZE) return false
    return this.mask[(v * MASK_SIZE + u) * 4] > 127
  }

  /** Blend every face toward one colour, for flashes and dimming. */
  tint(color: Rgb, amount: number): void {
    for (const material of this.materials) {
      material.uniforms.uTint.value.set(...color)
      material.uniforms.uTintAmount.value = amount
    }
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose()
    for (const material of this.materials) material.dispose()
    this.shadow.dispose()
  }
}

export interface FloorSpec {
  pattern: 'none' | 'grid' | 'dots'
  line: string
  lineAlpha: number
  cell?: number
  reach?: number
  shadow: string
  shadowAlpha: number
  /** How far the shadow reaches across the floor on x and z. The light is behind and to the left. */
  cast?: [number, number]
  /** A faint pool of light round the slab. Dark cards need it, or the shadow has nothing to darken. */
  glow?: string
  glowAlpha?: number
  /** Colour of the floor seen through the logo's openings, when they should read as deep wells. */
  well?: string
  wellAlpha?: number
}

/** The ground plane: a faint pattern and the logo's shadow. */
export class Floor implements Disposable {
  readonly mesh: THREE.Mesh
  private readonly geometry = new THREE.PlaneGeometry(40, 40)
  private readonly material: THREE.ShaderMaterial
  private blank: THREE.DataTexture | null = null

  /** Without a logo the floor is bare: nothing casts a shadow on it. */
  constructor(spec: FloorSpec, logo?: Logo) {
    this.geometry.rotateX(-Math.PI / 2)
    if (!logo) {
      this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
      this.blank.needsUpdate = true
    }
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: floorVert,
      fragmentShader: floorFrag,
      uniforms: {
        uShadow: { value: logo ? logo.shadow : this.blank },
        uExtent: { value: MASK_EXTENT },
        uShadowColor: { value: new THREE.Vector3(...rgb(spec.shadow)) },
        uShadowAlpha: { value: spec.shadowAlpha },
        uCast: { value: new THREE.Vector2(...(spec.cast ?? [0.32, 0.22])) },
        uGlow: { value: new THREE.Vector3(...rgb(spec.glow ?? '#000000')) },
        uGlowAlpha: { value: spec.glow ? (spec.glowAlpha ?? 0.03) : 0 },
        uWell: { value: new THREE.Vector3(...rgb(spec.well ?? '#000000')) },
        uWellAlpha: { value: spec.well ? (spec.wellAlpha ?? 0.8) : 0 },
        uLine: { value: new THREE.Vector3(...rgb(spec.line)) },
        uLineAlpha: { value: spec.lineAlpha },
        uPattern: { value: { none: 0, grid: 1, dots: 2 }[spec.pattern] },
        uCell: { value: spec.cell ?? 0.6 },
        uReach: { value: spec.reach ?? 3.4 },
      },
      transparent: true,
      depthWrite: false,
    })
    this.mesh = new THREE.Mesh(this.geometry, this.material)
    this.mesh.renderOrder = 0
  }

  set shadowAlpha(value: number) {
    this.material.uniforms.uShadowAlpha.value = value
  }

  set lineAlpha(value: number) {
    this.material.uniforms.uLineAlpha.value = value
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
    this.blank?.dispose()
  }
}

/** Collects what a card builds, so one call frees all of it. */
export class Kit implements Disposable {
  readonly scene = new THREE.Scene()
  readonly world: World
  /** The card's logo, once it has one. The film reads it to land a drop on the slab and to raise the slab from the floor. */
  mark: Logo | null = null
  private readonly owned: Disposable[] = []
  private readonly pools: Pool[] = []

  constructor(world: World) {
    this.world = world
  }

  logo(spec: LogoSpec): Logo {
    const logo = new Logo(spec)
    this.scene.add(logo.group)
    this.owned.push(logo)
    this.mark = logo
    return logo
  }

  floor(spec: FloorSpec, logo?: Logo): Floor {
    const floor = new Floor(spec, logo)
    this.scene.add(floor.mesh)
    this.owned.push(floor)
    return floor
  }

  streaks(capacity: number): Streaks {
    return this.pool(new Streaks(this.world, capacity))
  }

  marks(capacity: number): Marks {
    return this.pool(new Marks(capacity))
  }

  boxes(capacity: number): Boxes {
    return this.pool(new Boxes(capacity))
  }

  private pool<T extends Pool>(pool: T): T {
    this.scene.add(pool.mesh)
    this.owned.push(pool)
    this.pools.push(pool)
    return pool
  }

  begin(): void {
    for (const pool of this.pools) pool.begin()
  }

  end(): void {
    for (const pool of this.pools) pool.end()
  }

  dispose(): void {
    for (const item of this.owned) item.dispose()
  }
}
