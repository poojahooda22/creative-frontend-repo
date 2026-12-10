import mapText from './bengaluru-east.json?raw'
import { decode, fillBuffers, parseMapData, polylineLength, roadInstances, segmentBuffers, type Buffers, type Place, type SegmentBuffers, type Side, type Trail, type TrailSpec } from './data'
import { ARRIVE, PRE_ROLL } from './timeline'

// Everything the map draws, built from the OpenStreetMap file. It runs in a worker
// (build.worker.ts) so the page's main thread never stalls on it.

export const SEARCH_MPP = 14 // metres per CSS px in the search view: the trip's end stays in sight
export const SETS = 4 // a different set of streets lights up each cycle
const TRAIL_SPEED = 250 // CSS px/s on average (the reference: about 170 to 230 on a smaller card)
const MAX_TRAIL_M = (ARRIVE + PRE_ROLL) * TRAIL_SPEED * SEARCH_MPP // longer streets would need a faster head

/** Road tiers, drawn minor first, each one colour and one width on screen. */
export const ROAD_TIERS = [
  ['living_street', 'residential', 'unclassified'],
  ['tertiary', 'tertiary_link'],
  ['secondary', 'secondary_link'],
  ['primary', 'primary_link'],
  ['trunk', 'trunk_link', 'motorway', 'motorway_link'],
] as const

export interface MapBuild {
  dark: Buffers
  light: Buffers
  water: Buffers
  roads: Float32Array<ArrayBuffer>[] // per tier: [ax, ay, bx, by] per segment
  trip: SegmentBuffers
  tripPts: Float32Array<ArrayBuffer>
  trails: SegmentBuffers
  driver: SegmentBuffers
  driverPts: Float32Array<ArrayBuffer>
  places: Place[]
  drop: { x: number; y: number; name: string }
  pickupName: string
}

export function buildMap(): MapBuild {
  const data = parseMapData(mapText)

  // The searching trails: streets short enough for a head at the common speed, split into sets
  // with streets from every side in each. Each sets off so that all of a set reach the pickup
  // together.
  const bySide = new Map<Side, Trail[]>()
  for (const trail of data.trails) {
    if (trail.length > MAX_TRAIL_M) continue
    const list = bySide.get(trail.side) ?? []
    list.push(trail)
    bySide.set(trail.side, list)
  }
  const metresPerSecond = TRAIL_SPEED * SEARCH_MPP
  const specs: TrailSpec[] = []
  for (const list of bySide.values()) {
    list.forEach((trail, i) => {
      const pts = decode(trail.route)
      const travel = Math.min(ARRIVE + PRE_ROLL, Math.max(0.35, polylineLength(pts) / metresPerSecond))
      specs.push({ pts, set: i % SETS, start: ARRIVE - travel, travel })
    })
  }

  const tripPts = decode(data.trip.route)
  const driverPts = decode(data.driver.route)
  return {
    dark: fillBuffers(data.dark),
    light: fillBuffers(data.light),
    water: fillBuffers(data.water),
    roads: ROAD_TIERS.map((tier) => roadInstances(tier.flatMap((name) => data.roads.get(name) ?? []))),
    trip: segmentBuffers([{ pts: tripPts, set: -1, start: 0, travel: 1 }]),
    tripPts,
    trails: segmentBuffers(specs),
    driver: segmentBuffers([{ pts: driverPts, set: -1, start: 0, travel: 1 }]),
    driverPts,
    places: data.places,
    drop: data.drop,
    pickupName: data.pickup.name,
  }
}

const buffersOf = (b: MapBuild): Buffers[] => [b.dark, b.light, b.water]
const segmentsOf = (b: MapBuild): SegmentBuffers[] => [b.trip, b.trails, b.driver]

/** The arrays' memory, handed to the page instead of copied. */
export function transferables(build: MapBuild): ArrayBuffer[] {
  const list: ArrayBuffer[] = [build.tripPts.buffer, build.driverPts.buffer, ...build.roads.map((r) => r.buffer)]
  for (const b of buffersOf(build)) list.push(b.position.buffer, b.index.buffer)
  for (const s of segmentsOf(build)) list.push(s.position.buffer, s.ends.buffer, s.along.buffer, s.corner.buffer, s.info.buffer, s.index.buffer)
  return list
}

const isF32 = (v: unknown): v is Float32Array<ArrayBuffer> => v instanceof Float32Array
const isU32 = (v: unknown): v is Uint32Array<ArrayBuffer> => v instanceof Uint32Array
const has = (v: object, key: string): unknown => Reflect.get(v, key)
const isObject = (v: unknown): v is object => typeof v === 'object' && v !== null
const isBuffers = (v: unknown): v is Buffers => isObject(v) && isF32(has(v, 'position')) && isU32(has(v, 'index'))
const isSegments = (v: unknown): v is SegmentBuffers =>
  isObject(v) && ['position', 'ends', 'along', 'corner', 'info'].every((k) => isF32(has(v, k))) && isU32(has(v, 'index'))
const isPlace = (v: unknown): v is Place =>
  isObject(v) && typeof has(v, 'name') === 'string' && typeof has(v, 'x') === 'number' && typeof has(v, 'y') === 'number'

/** Checks the worker's message before the page builds geometry from it. */
export function isMapBuild(value: unknown): value is MapBuild {
  if (!isObject(value)) return false
  const roads = has(value, 'roads')
  const places = has(value, 'places')
  const drop = has(value, 'drop')
  return (
    ['dark', 'light', 'water'].every((k) => isBuffers(has(value, k))) &&
    Array.isArray(roads) &&
    roads.length === ROAD_TIERS.length &&
    roads.every(isF32) &&
    ['trip', 'trails', 'driver'].every((k) => isSegments(has(value, k))) &&
    isF32(has(value, 'tripPts')) &&
    isF32(has(value, 'driverPts')) &&
    Array.isArray(places) &&
    places.every(isPlace) &&
    isObject(drop) &&
    typeof has(drop, 'x') === 'number' &&
    typeof has(value, 'pickupName') === 'string'
  )
}
