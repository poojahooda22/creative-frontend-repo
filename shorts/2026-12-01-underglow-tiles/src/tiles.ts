import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

/** A point of a tile footprint, drawn flat in the shape plane before it is laid on the floor. */
export type Vec2 = readonly [number, number]

export interface TileSpec {
  id: string
  kind: 'triangle' | 'block' | 'display'
  /** Convex footprint in the shape plane, counter-clockwise, centred on the tile's grid cell. */
  footprint: readonly Vec2[]
  height: number
}

/** Where a tile rests: floor position, height of its base, and turn about the vertical axis. */
export interface Pose {
  x: number
  z: number
  y: number
  yaw: number
}

export interface Formation {
  /** One pose per tile, in the order of TILES. */
  poses: readonly Pose[]
  /** How strongly each tile's strip glows in this formation, 0 to 1. */
  glow: readonly number[]
  /** Take-off order. Tiles that end up underneath others go first. */
  order: readonly number[]
}

export const CORNER_RADIUS = 0.14
export const BEVEL = 0.07
const CORNER_STEPS = 10
const TRIANGLE_HEIGHT = 0.34
const BLOCK_HEIGHT = 0.46
export const DISPLAY_HEIGHT = 0.16

/** The strip of light under each tile: how far it reaches under the base and past the outline. */
export const RIM_INSET = BEVEL + 0.035
export const RIM_OUTSET = 0.006
const RIM_LIFT = 0.003

const HALF = 0.5
const TRIANGLE: readonly Vec2[] = [
  [-HALF, -HALF],
  [HALF, -HALF],
  [-HALF, HALF],
]
const SQUARE: readonly Vec2[] = [
  [-HALF, -HALF],
  [HALF, -HALF],
  [HALF, HALF],
  [-HALF, HALF],
]

export const TILES: readonly TileSpec[] = [
  { id: 'west', kind: 'triangle', footprint: TRIANGLE, height: TRIANGLE_HEIGHT },
  { id: 'south', kind: 'triangle', footprint: TRIANGLE, height: TRIANGLE_HEIGHT },
  { id: 'east', kind: 'triangle', footprint: TRIANGLE, height: TRIANGLE_HEIGHT },
  { id: 'north', kind: 'triangle', footprint: TRIANGLE, height: TRIANGLE_HEIGHT },
  { id: 'display', kind: 'display', footprint: SQUARE, height: DISPLAY_HEIGHT },
  { id: 'block', kind: 'block', footprint: SQUARE, height: BLOCK_HEIGHT },
]

/** Distance between neighbouring grid cells: one tile plus the seam the light leaks through. */
const PITCH = 1.07
const QUARTER = Math.PI / 2

/**
 * A triangle's right angle sits at the south-west corner of its cell at yaw 0,
 * south-east at a quarter turn, north-east at a half turn, north-west at three quarters.
 */
const pinwheel: Formation = {
  poses: [
    { x: -PITCH, z: 0, y: 0, yaw: Math.PI },
    { x: 0, z: PITCH, y: 0, yaw: -QUARTER },
    { x: PITCH, z: 0, y: 0, yaw: 0 },
    { x: 0, z: -PITCH, y: 0, yaw: QUARTER },
    { x: 0, z: 0, y: 0, yaw: 0 },
    { x: PITCH, z: -PITCH, y: 0, yaw: 0 },
  ],
  glow: [1, 0.85, 0.5, 0.4, 0.9, 0.6],
  order: [4, 0, 1, 2, 3, 5],
}

/** Two triangles share a cell as a split square. `gap` pushes each one towards its own corner. */
function pair(
  cx: number,
  cz: number,
  y: number,
  turn: number,
  gap: number,
  crossed: boolean,
): [Pose, Pose] {
  const base = crossed ? QUARTER : 0
  // Offsets of the two right-angle corners before the cell is turned: south-west and north-east,
  // or south-east and north-west for the crossed pair.
  const first: Vec2 = crossed ? [gap, gap] : [-gap, gap]
  const second: Vec2 = [-first[0], -first[1]]
  const place = (offset: Vec2, yaw: number): Pose => ({
    x: cx + offset[0] * Math.cos(turn) + offset[1] * Math.sin(turn),
    z: cz - offset[0] * Math.sin(turn) + offset[1] * Math.cos(turn),
    y,
    yaw: turn + yaw,
  })
  return [place(first, base), place(second, base + Math.PI)]
}

function staircase(): Formation {
  const [lowerA, lowerB] = pair(PITCH, 0, 0, 0, 0.03, false)
  const [upperA, upperB] = pair(PITCH, 0, TRIANGLE_HEIGHT, 0, 0.03, true)
  return {
    poses: [
      lowerA,
      lowerB,
      upperA,
      upperB,
      { x: -PITCH, z: 0, y: 0, yaw: 0 },
      { x: 0, z: 0, y: 0, yaw: 0 },
    ],
    glow: [0.7, 0.7, 1, 1, 0.9, 0.8],
    order: [4, 5, 0, 1, 2, 3],
  }
}

function arc(): Formation {
  const radius = 3
  const step = 0.375
  const angles = [-1.5, -0.5, 0.5, 1.5].map((slot) => slot * step)
  // Each slot sits on a circle centred in front of the cluster and faces along the curve.
  const slot = (angle: number) => ({
    x: radius * Math.sin(angle),
    z: radius * (1 - Math.cos(angle)) - 0.2,
    turn: -angle,
  })
  const left = slot(angles[0])
  const display = slot(angles[1])
  const block = slot(angles[2])
  const right = slot(angles[3])
  const [westTile, southTile] = pair(left.x, left.z, 0, left.turn, 0.07, false)
  const [eastTile, northTile] = pair(right.x, right.z, 0, right.turn, 0.07, true)
  return {
    poses: [
      westTile,
      southTile,
      eastTile,
      northTile,
      { x: display.x, z: display.z, y: 0, yaw: display.turn },
      { x: block.x, z: block.z, y: 0, yaw: block.turn },
    ],
    glow: [0.9, 0.9, 0.9, 0.9, 1, 0.75],
    order: [0, 1, 4, 5, 2, 3],
  }
}

/** One formation per product, in the order of PRODUCTS in content.ts. */
export const FORMATIONS: readonly Formation[] = [pinwheel, staircase(), arc()]

/** Radius of a sphere around the origin that holds every formation, used to frame the camera. */
export const CLUSTER_RADIUS = 2.1

/** Moves every edge of a convex counter-clockwise polygon outwards by `distance`, inwards when negative. */
export function offsetPolygon(points: readonly Vec2[], distance: number): Vec2[] {
  const count = points.length
  const result: Vec2[] = []
  for (let i = 0; i < count; i++) {
    const prev = points[(i + count - 1) % count]
    const curr = points[i]
    const next = points[(i + 1) % count]
    const inLength = Math.hypot(curr[0] - prev[0], curr[1] - prev[1])
    const outLength = Math.hypot(next[0] - curr[0], next[1] - curr[1])
    // Outward normals of the edge arriving at this corner and the edge leaving it.
    const inNormal: Vec2 = [(curr[1] - prev[1]) / inLength, -(curr[0] - prev[0]) / inLength]
    const outNormal: Vec2 = [(next[1] - curr[1]) / outLength, -(next[0] - curr[0]) / outLength]
    // The new corner is where the two shifted edges cross.
    const scale = distance / (1 + inNormal[0] * outNormal[0] + inNormal[1] * outNormal[1])
    result.push([
      curr[0] + (inNormal[0] + outNormal[0]) * scale,
      curr[1] + (inNormal[1] + outNormal[1]) * scale,
    ])
  }
  return result
}

/**
 * Points around a convex counter-clockwise polygon with its corners rounded to `radius`.
 * Two calls on offsets of the same polygon return the same number of points in the same order.
 */
export function roundedOutline(points: readonly Vec2[], radius: number): Vec2[] {
  const count = points.length
  const result: Vec2[] = []
  for (let i = 0; i < count; i++) {
    const prev = points[(i + count - 1) % count]
    const curr = points[i]
    const next = points[(i + 1) % count]
    const toPrevLength = Math.hypot(prev[0] - curr[0], prev[1] - curr[1])
    const toNextLength = Math.hypot(next[0] - curr[0], next[1] - curr[1])
    const toPrev: Vec2 = [(prev[0] - curr[0]) / toPrevLength, (prev[1] - curr[1]) / toPrevLength]
    const toNext: Vec2 = [(next[0] - curr[0]) / toNextLength, (next[1] - curr[1]) / toNextLength]
    const cosine = THREE.MathUtils.clamp(toPrev[0] * toNext[0] + toPrev[1] * toNext[1], -1, 1)
    const halfAngle = Math.acos(cosine) / 2
    const cut = radius / Math.tan(halfAngle)
    const start: Vec2 = [curr[0] + toPrev[0] * cut, curr[1] + toPrev[1] * cut]
    const bisectorLength = Math.hypot(toPrev[0] + toNext[0], toPrev[1] + toNext[1])
    const centreDistance = radius / Math.sin(halfAngle)
    const centre: Vec2 = [
      curr[0] + ((toPrev[0] + toNext[0]) / bisectorLength) * centreDistance,
      curr[1] + ((toPrev[1] + toNext[1]) / bisectorLength) * centreDistance,
    ]
    const startAngle = Math.atan2(start[1] - centre[1], start[0] - centre[0])
    const sweep = Math.PI - 2 * halfAngle
    for (let s = 0; s <= CORNER_STEPS; s++) {
      const angle = startAngle + (sweep * s) / CORNER_STEPS
      result.push([centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle)])
    }
  }
  return result
}

function sliceGroup(source: THREE.BufferGeometry, materialIndex: number): THREE.BufferGeometry {
  const group = source.groups.find((entry) => entry.materialIndex === materialIndex)
  if (!group) throw new Error(`Extruded tile is missing group ${materialIndex}`)
  const positions = source.getAttribute('position').array
  const slice = new THREE.BufferGeometry()
  slice.setAttribute(
    'position',
    new THREE.BufferAttribute(positions.slice(group.start * 3, (group.start + group.count) * 3), 3),
  )
  return slice
}

/**
 * A thick tile with rounded corners and soft edges, standing on y = 0.
 * The flat faces keep flat normals; the walls and edges are welded and smoothed.
 */
export function buildTileGeometry(spec: TileSpec): THREE.BufferGeometry {
  const outline = roundedOutline(spec.footprint, CORNER_RADIUS)
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: spec.height - 2 * BEVEL,
    bevelEnabled: true,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    // Start the edge rounding inside the outline so the widest point of the tile is the footprint.
    bevelOffset: -BEVEL,
    bevelSegments: 6,
    steps: 1,
  })
  const faces = sliceGroup(extruded, 0)
  faces.computeVertexNormals()
  const walls = mergeVertices(sliceGroup(extruded, 1), 1e-4)
  walls.computeVertexNormals()
  const geometry = mergeGeometries([faces, walls.toNonIndexed()])
  if (!geometry) throw new Error(`Could not assemble tile ${spec.id}`)
  // The shape plane becomes the floor: shape y runs towards -z, the extrusion runs up.
  geometry.rotateX(-QUARTER)
  geometry.translate(0, BEVEL, 0)
  return geometry
}

/**
 * The strip of light under a tile: a flat band that follows the footprint just above the surface
 * the tile rests on. `aAcross` runs from the hidden inner edge (0) to the outer edge (1),
 * `aAlong` once around the outline (0 to 1).
 */
export function buildRimGeometry(spec: TileSpec): THREE.BufferGeometry {
  const inner = roundedOutline(offsetPolygon(spec.footprint, -RIM_INSET), CORNER_RADIUS - RIM_INSET)
  const outer = roundedOutline(offsetPolygon(spec.footprint, RIM_OUTSET), CORNER_RADIUS + RIM_OUTSET)
  const count = outer.length
  const lengths = [0]
  for (let i = 1; i <= count; i++) {
    const a = outer[i - 1]
    const b = outer[i % count]
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const total = lengths[count]
  const positions: number[] = []
  const across: number[] = []
  const along: number[] = []
  const indices: number[] = []
  // The first column is repeated at the end so `aAlong` reaches 1 without wrapping inside a quad.
  for (let i = 0; i <= count; i++) {
    const a = inner[i % count]
    const b = outer[i % count]
    positions.push(a[0], RIM_LIFT, -a[1], b[0], RIM_LIFT, -b[1])
    across.push(0, 1)
    along.push(lengths[i] / total, lengths[i] / total)
    if (i < count) {
      const base = i * 2
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aAcross', new THREE.Float32BufferAttribute(across, 1))
  geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1))
  geometry.setIndex(indices)
  return geometry
}

/**
 * The footprint as the floor shader needs it: the sharp polygon pulled in by the corner radius,
 * in the tile's own floor coordinates (x, z). The shader adds the radius back as a distance.
 */
export function haloPolygon(spec: TileSpec): THREE.Vector2[] {
  return offsetPolygon(spec.footprint, -CORNER_RADIUS).map(([x, y]) => new THREE.Vector2(x, -y))
}
