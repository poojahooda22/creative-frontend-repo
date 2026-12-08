import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { rgb, type Rgb } from './util'
import solidVert from '../shaders/solid.vert'
import solidFrag from '../shaders/solid.frag'
import streakVert from '../shaders/streak.vert'
import streakFrag from '../shaders/streak.frag'
import ringVert from '../shaders/ring.vert'
import ringFrag from '../shaders/ring.frag'
import floorVert from '../shaders/floor.vert'
import floorFrag from '../shaders/floor.frag'

// Copied forward from the Token Rain short and cut down to what one mark and its rain need.

const AZIMUTH = (20 * Math.PI) / 180
const ELEVATION = (44 * Math.PI) / 180
/** World units that fit across the canvas, whatever its size. */
const SPAN = 6.9
/** Where the floor's centre sits, as a share of the canvas height. */
const ORIGIN_Y = 0.64
const MASK_EXTENT = 2.6
const MASK_SIZE = 384

type Vec3 = [number, number, number]

interface Disposable {
  dispose(): void
}

/** One WebGL renderer and one fixed isometric camera. It draws into its own canvas; a phone copies the picture out. */
export class World {
  readonly renderer: THREE.WebGLRenderer
  readonly camera: THREE.OrthographicCamera
  /** Unit vector from the scene toward the camera. */
  readonly view = new THREE.Vector3()
  private readonly probe = new THREE.Vector3()
  private aspect = 0
  private origin: [number, number] = [0, 0]
  private axisX: [number, number] = [0, 0]
  private axisY: [number, number] = [0, 0]
  private axisZ: [number, number] = [0, 0]

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(1)
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
    this.view.set(Math.sin(AZIMUTH) * Math.cos(ELEVATION), Math.sin(ELEVATION), Math.cos(AZIMUTH) * Math.cos(ELEVATION))
  }

  /** Fit the picture to a canvas of this many device pixels. The same world width always spans it. */
  frame(width: number, height: number): void {
    const canvas = this.renderer.domElement
    // Assigning a canvas its own size still throws the drawing buffer away, so only do it on a real change.
    if (canvas.width !== width || canvas.height !== height) this.renderer.setSize(width, height, false)
    const aspect = width / height
    if (aspect === this.aspect) return
    this.aspect = aspect
    const halfW = SPAN / 2
    const halfH = halfW / aspect
    this.camera.left = -halfW
    this.camera.right = halfW
    this.camera.top = halfH
    this.camera.bottom = -halfH
    this.camera.position.copy(this.view).multiplyScalar(60)
    this.camera.lookAt(0, 0, 0)
    this.camera.translateY((ORIGIN_Y - 0.5) * 2 * halfH)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld(true)

    // The camera never turns, so projection is one affine map; measure it for this shape of canvas.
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
    return [this.probe.x * 0.5 + 0.5, -this.probe.y * 0.5 + 0.5]
  }

  /** World point to a place on the canvas: 0..1 across and 0..1 down. */
  project(x: number, y: number, z: number): [number, number] {
    return [
      this.origin[0] + x * this.axisX[0] + y * this.axisY[0] + z * this.axisZ[0],
      this.origin[1] + x * this.axisX[1] + y * this.axisY[1] + z * this.axisZ[1],
    ]
  }

  render(scene: THREE.Scene): void {
    this.renderer.render(scene, this.camera)
  }

  dispose(): void {
    this.renderer.dispose()
  }
}

/** A fixed-capacity set of instances that the scene refills every frame. */
abstract class Pool implements Disposable {
  readonly mesh: THREE.Mesh
  protected readonly geometry: THREE.InstancedBufferGeometry
  protected readonly material: THREE.ShaderMaterial
  protected count = 0
  private readonly capacity: number
  private readonly attributes: THREE.InstancedBufferAttribute[] = []

  constructor(base: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, capacity: number, layout: Record<string, number>) {
    this.capacity = capacity
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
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
    this.mesh = new THREE.Mesh(this.geometry, this.material)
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

/** Drops in flight. */
export class Streaks extends Pool {
  constructor(world: World, capacity: number) {
    super(new THREE.PlaneGeometry(1, 1), streakVert, streakFrag, { uView: { value: world.view } }, capacity, { aHead: 3, aTail: 3, aStyle: 4, aColor: 3 })
    this.mesh.renderOrder = 3
  }

  /** `tail` is the vector from the head to the far end of the streak. */
  add(head: Vec3, tail: Vec3, width: number, color: Rgb, alpha: number): void {
    if (alpha <= 0.003) return
    const i = this.slot()
    this.write('aHead', i, head)
    this.write('aTail', i, tail)
    this.write('aStyle', i, [width, alpha, 0, 0])
    this.write('aColor', i, color)
  }
}

/** Ripples: rings that lie flat on the floor or on the mark's top. */
export class Rings extends Pool {
  constructor(capacity: number) {
    super(new THREE.PlaneGeometry(1, 1), ringVert, ringFrag, {}, capacity, { aCenter: 3, aRing: 4, aColor: 3 })
    this.mesh.renderOrder = 2
  }

  add(center: Vec3, radius: number, width: number, color: Rgb, alpha: number): void {
    if (alpha <= 0.003 || radius <= 0) return
    const i = this.slot()
    this.write('aCenter', i, center)
    this.write('aRing', i, [radius, width, alpha, 0])
    this.write('aColor', i, color)
  }
}

export interface MarkSpec {
  /** SVG path data for the outline. */
  d: string
  top: string
  front: string
  right: string
  /** World size of the mark's longer side. */
  size: number
  depth: number
}

/** The brand mark as an extruded slab lying flat. */
export class Mark implements Disposable {
  readonly group = new THREE.Group()
  readonly depth: number
  readonly shadow: THREE.CanvasTexture
  private readonly geometry: THREE.BufferGeometry
  private readonly material: THREE.ShaderMaterial
  private readonly mask: Uint8ClampedArray

  constructor(spec: MarkSpec) {
    this.depth = spec.depth
    const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${spec.d}"/></svg>`)
    const shapes = data.paths.flatMap((path) => SVGLoader.createShapes(path))
    const box = new THREE.Box2()
    for (const shape of shapes) for (const point of shape.getPoints(8)) box.expandByPoint(point)
    const center = box.getCenter(new THREE.Vector2())
    const extent = box.getSize(new THREE.Vector2())
    const scale = spec.size / Math.max(extent.x, extent.y)

    const extruded = new THREE.ExtrudeGeometry(shapes, { depth: spec.depth, bevelEnabled: false, curveSegments: 28 })
    // SVG x stays world x, SVG y (down the page) becomes world z (toward the viewer), and the extrusion stands up.
    extruded.translate(-center.x, -center.y, 0)
    extruded.scale(scale, scale, 1)
    extruded.rotateX(Math.PI / 2)
    extruded.translate(0, spec.depth, 0)
    // Curved walls shade smoothly; corners sharper than 40 degrees stay hard.
    this.geometry = toCreasedNormals(extruded, (40 * Math.PI) / 180)
    extruded.dispose()
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: solidVert,
      fragmentShader: solidFrag,
      uniforms: {
        uTop: { value: new THREE.Vector3(...rgb(spec.top)) },
        uFront: { value: new THREE.Vector3(...rgb(spec.front)) },
        uRight: { value: new THREE.Vector3(...rgb(spec.right)) },
        uDepth: { value: spec.depth },
        uTint: { value: new THREE.Vector3() },
        uTintAmount: { value: 0 },
        uOpacity: { value: 1 },
      },
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(this.geometry, this.material)
    mesh.renderOrder = 1
    this.group.add(mesh)

    // A top-down picture of the mark: the test for "does this drop land on it", and its shadow.
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = MASK_SIZE
    const g = canvas.getContext('2d', { willReadFrequently: true })
    if (!g) throw new Error('Mark: no 2D context for the mask')
    const perUnit = MASK_SIZE / (2 * MASK_EXTENT)
    g.fillStyle = '#000'
    g.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    g.setTransform(scale * perUnit, 0, 0, scale * perUnit, MASK_SIZE / 2 - center.x * scale * perUnit, MASK_SIZE / 2 - center.y * scale * perUnit)
    g.fillStyle = '#fff'
    g.fill(new Path2D(spec.d))
    this.mask = g.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data

    const soft = document.createElement('canvas')
    soft.width = soft.height = MASK_SIZE
    const blur = soft.getContext('2d')
    if (!blur) throw new Error('Mark: no 2D context for the shadow')
    blur.fillStyle = '#000'
    blur.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    blur.filter = `blur(${Math.round(0.12 * perUnit)}px)`
    blur.drawImage(canvas, 0, 0)
    this.shadow = new THREE.CanvasTexture(soft)
    this.shadow.flipY = false
    this.shadow.minFilter = THREE.LinearFilter
    this.shadow.generateMipmaps = false
  }

  /** Is the point (x, z) under the mark's outline? */
  inside(x: number, z: number): boolean {
    const u = Math.floor((x / (2 * MASK_EXTENT) + 0.5) * MASK_SIZE)
    const v = Math.floor((z / (2 * MASK_EXTENT) + 0.5) * MASK_SIZE)
    if (u < 0 || v < 0 || u >= MASK_SIZE || v >= MASK_SIZE) return false
    return this.mask[(v * MASK_SIZE + u) * 4] > 127
  }

  /** Blend every face toward one colour: how the mark goes quiet when a payment fails. */
  tint(color: Rgb, amount: number): void {
    this.material.uniforms.uTint.value.set(...color)
    this.material.uniforms.uTintAmount.value = amount
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
    this.shadow.dispose()
  }
}

export interface FloorSpec {
  dots: string
  dotAlpha: number
  shadow: string
  shadowAlpha: number
}

/** The ground plane: faint dots and the mark's shadow. */
export class Floor implements Disposable {
  readonly mesh: THREE.Mesh
  private readonly geometry = new THREE.PlaneGeometry(40, 40)
  private readonly material: THREE.ShaderMaterial

  constructor(spec: FloorSpec, mark: Mark) {
    this.geometry.rotateX(-Math.PI / 2)
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: floorVert,
      fragmentShader: floorFrag,
      uniforms: {
        uShadow: { value: mark.shadow },
        uExtent: { value: MASK_EXTENT },
        uShadowColor: { value: new THREE.Vector3(...rgb(spec.shadow)) },
        uShadowAlpha: { value: spec.shadowAlpha },
        uLine: { value: new THREE.Vector3(...rgb(spec.dots)) },
        uLineAlpha: { value: spec.dotAlpha },
        uCell: { value: 0.5 },
        uReach: { value: 3.3 },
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

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
  }
}
