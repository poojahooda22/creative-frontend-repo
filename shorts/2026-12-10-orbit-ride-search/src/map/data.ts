import { ShapeUtils, Vector2 } from 'three'

// The map file written by prep/build-map.mjs: metres around the pickup, north up, y down,
// every polyline delta-encoded as [x0, y0, dx1, dy1, ...]. Map data © OpenStreetMap
// contributors (ODbL). The builders below return plain typed arrays, so they can run in a
// worker and be handed to the page without copying.

/** Triangles: 2D positions (metres) and indices into them. */
export interface Buffers {
  position: Float32Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
}

/** One quad per street segment, with what the trail and route shaders need per corner. */
export interface SegmentBuffers {
  position: Float32Array<ArrayBuffer>
  ends: Float32Array<ArrayBuffer>
  along: Float32Array<ArrayBuffer>
  corner: Float32Array<ArrayBuffer>
  info: Float32Array<ArrayBuffer>
  index: Uint32Array<ArrayBuffer>
}

export type Side = 'N' | 'E' | 'S' | 'W'

export interface Trail {
  side: Side
  length: number
  route: number[]
}

export type PlaceKind = 'suburb' | 'quarter' | 'neighbourhood'

/** A named area, labelled on the map in English and Kannada. Metres from the pickup. */
export interface Place {
  name: string
  kn: string | null
  kind: PlaceKind
  x: number
  y: number
}

export interface MapData {
  attribution: string
  pickup: { lat: number; lon: number; name: string }
  drop: { x: number; y: number; name: string }
  roads: Map<string, number[][]>
  dark: number[][]
  light: number[][]
  water: number[][]
  places: Place[]
  trip: { length: number; route: number[] }
  trails: Trail[]
  driver: { length: number; route: number[] }
}

const get = (value: object, key: string): unknown => Reflect.get(value, key)
const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null
const isNumbers = (value: unknown): value is number[] => Array.isArray(value) && value.every((n) => typeof n === 'number')
const isLines = (value: unknown): value is number[][] => Array.isArray(value) && value.every(isNumbers)
const isSide = (value: unknown): value is Side => value === 'N' || value === 'E' || value === 'S' || value === 'W'
const isKind = (value: unknown): value is PlaceKind => value === 'suburb' || value === 'quarter' || value === 'neighbourhood'

function place(value: unknown, i: number): Place {
  if (!isObject(value)) throw new Error(`map data: place ${i} is not an object`)
  const kind = get(value, 'kind')
  if (!isKind(kind)) throw new Error(`map data: place ${i} has an unknown kind`)
  const kn = get(value, 'kn')
  if (kn !== null && typeof kn !== 'string') throw new Error(`map data: place ${i} has a bad Kannada name`)
  return { name: stringAt(value, 'name'), kn, kind, x: numberAt(value, 'x'), y: numberAt(value, 'y') }
}

function lines(value: object, key: string): number[][] {
  const v = get(value, key)
  if (!isLines(v)) throw new Error(`map data: "${key}" is not a list of polylines`)
  return v
}

function numberAt(value: object, key: string): number {
  const v = get(value, key)
  if (typeof v !== 'number') throw new Error(`map data: "${key}" is not a number`)
  return v
}

function stringAt(value: object, key: string): string {
  const v = get(value, key)
  if (typeof v !== 'string') throw new Error(`map data: "${key}" is not a string`)
  return v
}

function route(value: unknown, what: string): { length: number; route: number[] } {
  if (!isObject(value)) throw new Error(`map data: ${what} is not an object`)
  const r = get(value, 'route')
  if (!isNumbers(r) || r.length < 4) throw new Error(`map data: ${what} has no route`)
  return { length: numberAt(value, 'length'), route: r }
}

/** Parses and checks the map file, so a bad build fails here and not as a blank map. */
export function parseMapData(text: string): MapData {
  const raw: unknown = JSON.parse(text)
  if (!isObject(raw)) throw new Error('map data: not an object')
  const roadsRaw = get(raw, 'roads')
  if (!isObject(roadsRaw)) throw new Error('map data: "roads" is not an object')
  const roads = new Map<string, number[][]>()
  for (const name of Object.keys(roadsRaw)) roads.set(name, lines(roadsRaw, name))
  const pickupRaw = get(raw, 'pickup')
  if (!isObject(pickupRaw)) throw new Error('map data: "pickup" is not an object')
  const dropRaw = get(raw, 'drop')
  if (!isObject(dropRaw)) throw new Error('map data: "drop" is not an object')
  const trailsRaw = get(raw, 'trails')
  if (!Array.isArray(trailsRaw)) throw new Error('map data: "trails" is not a list')
  const trails = trailsRaw.map((t: unknown, i): Trail => {
    if (!isObject(t)) throw new Error(`map data: trail ${i} is not an object`)
    const side = get(t, 'side')
    if (!isSide(side)) throw new Error(`map data: trail ${i} has no side`)
    return { side, ...route(t, `trail ${i}`) }
  })
  const placesRaw = get(raw, 'places')
  if (!Array.isArray(placesRaw)) throw new Error('map data: "places" is not a list')
  return {
    attribution: stringAt(raw, 'attribution'),
    pickup: { lat: numberAt(pickupRaw, 'lat'), lon: numberAt(pickupRaw, 'lon'), name: stringAt(pickupRaw, 'name') },
    drop: { x: numberAt(dropRaw, 'x'), y: numberAt(dropRaw, 'y'), name: stringAt(dropRaw, 'name') },
    roads,
    dark: lines(raw, 'dark'),
    light: lines(raw, 'light'),
    water: lines(raw, 'water'),
    places: placesRaw.map(place),
    trip: route(get(raw, 'trip'), 'the trip'),
    trails,
    driver: route(get(raw, 'driver'), 'the driver'),
  }
}

/** Street segments as instance data, [ax, ay, bx, by] each, for the road shader. */
export function roadInstances(lineList: readonly number[][]): Float32Array<ArrayBuffer> {
  const ends: number[] = []
  for (const encoded of lineList) {
    const pts = decode(encoded)
    for (let i = 0; i + 3 < pts.length; i += 2) {
      if (pts[i] === pts[i + 2] && pts[i + 1] === pts[i + 3]) continue
      ends.push(pts[i], pts[i + 1], pts[i + 2], pts[i + 3])
    }
  }
  return new Float32Array(ends)
}

/** Undoes the delta encoding: absolute metres, interleaved x, y. */
export function decode(encoded: readonly number[]): Float32Array<ArrayBuffer> {
  const out = new Float32Array(encoded.length)
  let x = 0
  let y = 0
  for (let i = 0; i + 1 < encoded.length; i += 2) {
    x = i === 0 ? encoded[0] : x + encoded[i]
    y = i === 0 ? encoded[1] : y + encoded[i + 1]
    out[i] = x
    out[i + 1] = y
  }
  return out
}

function isConvex(pts: Float32Array): boolean {
  const n = pts.length / 2
  let sign = 0
  for (let i = 0; i < n; i++) {
    const ax = pts[2 * i]
    const ay = pts[2 * i + 1]
    const bx = pts[2 * ((i + 1) % n)]
    const by = pts[2 * ((i + 1) % n) + 1]
    const cx = pts[2 * ((i + 2) % n)]
    const cy = pts[2 * ((i + 2) % n) + 1]
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx)
    if (Math.abs(cross) < 1e-6) continue
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

const indexed = (positions: number[], indices: number[]): Buffers => ({
  position: new Float32Array(positions),
  index: new Uint32Array(indices),
})

/** Filled polygons. Most buildings are convex and take a fan; the rest go through earcut. */
export function fillBuffers(rings: readonly number[][]): Buffers {
  const positions: number[] = []
  const indices: number[] = []
  for (const encoded of rings) {
    const pts = decode(encoded)
    const n = pts.length / 2
    if (n < 3) continue
    const base = positions.length / 2
    for (let i = 0; i < pts.length; i++) positions.push(pts[i])
    if (isConvex(pts)) {
      for (let i = 1; i < n - 1; i++) indices.push(base, base + i, base + i + 1)
      continue
    }
    const contour: Vector2[] = []
    for (let i = 0; i < n; i++) contour.push(new Vector2(pts[2 * i], pts[2 * i + 1]))
    for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) indices.push(base + a, base + b, base + c)
  }
  return indexed(positions, indices)
}

export interface TrailSpec {
  pts: Float32Array
  set: number // which cycle's set it belongs to
  start: number // s into the cycle when it sets off
  travel: number // s from setting off to reaching the pickup
}

/**
 * Light trails as one quad per segment (the deck.gl TripsLayer idea): the geometry is fixed and
 * the shader decides, from the time, which part of each street is lit.
 */
export function segmentBuffers(trails: readonly TrailSpec[]): SegmentBuffers {
  const position: number[] = []
  const ends: number[] = []
  const along: number[] = []
  const corner: number[] = []
  const info: number[] = []
  const indices: number[] = []
  for (const t of trails) {
    const n = t.pts.length / 2
    let length = 0
    for (let i = 0; i + 1 < n; i++) length += Math.hypot(t.pts[2 * i + 2] - t.pts[2 * i], t.pts[2 * i + 3] - t.pts[2 * i + 1])
    let s = 0
    for (let i = 0; i + 1 < n; i++) {
      const ax = t.pts[2 * i]
      const ay = t.pts[2 * i + 1]
      const bx = t.pts[2 * i + 2]
      const by = t.pts[2 * i + 3]
      const len = Math.hypot(bx - ax, by - ay)
      if (len < 0.01) continue
      const base = position.length / 2
      for (const [cx, cy] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]) {
        position.push(cx < 0 ? ax : bx, cx < 0 ? ay : by)
        ends.push(ax, ay, bx, by)
        along.push(s, s + len)
        corner.push(cx, cy)
        info.push(t.set, t.start, t.travel, length)
      }
      indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
      s += len
    }
  }
  return {
    position: new Float32Array(position),
    ends: new Float32Array(ends),
    along: new Float32Array(along),
    corner: new Float32Array(corner),
    info: new Float32Array(info),
    index: new Uint32Array(indices),
  }
}

/** Total length of a decoded polyline, metres. */
export function polylineLength(pts: Float32Array): number {
  let length = 0
  for (let i = 0; i + 3 < pts.length; i += 2) length += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1])
  return length
}

/** The point `s` metres along a decoded polyline, and the direction it runs there. */
export function pointAlong(pts: Float32Array, s: number): { x: number; y: number; dx: number; dy: number } {
  let rest = Math.max(0, s)
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const dx = pts[i + 2] - pts[i]
    const dy = pts[i + 3] - pts[i + 1]
    const len = Math.hypot(dx, dy)
    if (len < 1e-6) continue
    if (rest <= len || i + 4 >= pts.length) {
      const k = Math.min(1, rest / len)
      return { x: pts[i] + dx * k, y: pts[i + 1] + dy * k, dx: dx / len, dy: dy / len }
    }
    rest -= len
  }
  return { x: pts[0], y: pts[1], dx: 1, dy: 0 }
}
