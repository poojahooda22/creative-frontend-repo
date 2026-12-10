import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { loadFonts } from './engine/poster'
import { LOOP } from './engine/util'
import { Film } from './film'
import { Reel, REEL_SECONDS } from './reel/reel'

// The page's recording side, switched on by ?capture. A script outside the browser calls these
// (see check/film.mjs): stills and contact sheets for review, and H.264 files for posting.

interface Recording {
  bytes: number
  frames: number
  codec: string
  width: number
  height: number
}

interface SeamReport {
  /** Mean pixel change from the last frame of the loop to the first. */
  seam: number
  /** Mean pixel change between two neighbouring frames in mid-loop, for scale. */
  step: number
}

interface CostReport {
  /** Filling one card's instance buffers. */
  update: number
  /** That, plus the WebGL draw. */
  render: number
  /** That, plus copying the scene into the poster and the card's interface pieces. */
  stage: number
  /** The whole card with its header and footer. */
  draw: number
  /** The film at each time asked for. */
  film: Record<string, number>
}

export interface CaptureApi {
  cards: string[]
  still(slug: string, t: number): string
  sheet(slug: string, times: number[], columns: number, cellWidth: number): string
  seam(slug: string, fps: number): SeamReport
  record(slugs: string[], fps: number, megabits: number): Promise<Recording>
  /** Length of the film of all the cards, in seconds. */
  reelSeconds: number
  reelStill(T: number): string
  reelSheet(times: number[], columns: number, cellWidth: number): string
  recordReel(fps: number, megabits: number): Promise<Recording>
  /** Mean pixel change from each frame of the film to the next. A jump that nothing on screen explains shows up as a spike. */
  reelSteps(fps: number): number[]
  /** Main-thread milliseconds per frame, averaged over `runs` frames: the parts of one card, and the film at the given times. */
  cost(runs: number, filmTimes: number[]): CostReport
  chunkCount(): number
  chunk(index: number): string
}

declare global {
  interface Window {
    __film?: CaptureApi
    __filmError?: string
  }
}

const CHUNK = 256 * 1024
// Best first. A software encoder may only offer the baseline profile.
const CODECS = ['avc1.64002A', 'avc1.640033', 'avc1.4D402A', 'avc1.42E02A', 'avc1.42002A']

function numberParam(name: string, fallback: number): number {
  const raw = new URLSearchParams(location.search).get(name)
  if (raw === null) return fallback
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) throw new Error(`?${name} must be a positive number, got "${raw}"`)
  return value
}

function pixels(canvas: HTMLCanvasElement, probe: CanvasRenderingContext2D): Uint8ClampedArray {
  probe.drawImage(canvas, 0, 0, probe.canvas.width, probe.canvas.height)
  return probe.getImageData(0, 0, probe.canvas.width, probe.canvas.height).data
}

function meanDifference(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let total = 0
  for (let i = 0; i < a.length; i += 4) total += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
  return total / ((a.length / 4) * 3)
}

export async function installCapture(): Promise<void> {
  await loadFonts()
  const film = new Film(numberParam('scale', 1.5), numberParam('ss', 2))
  const reel = new Reel(film)
  const canvas = film.poster.canvas
  let recorded = new Uint8Array(0)

  /** A contact sheet of `count` frames; `draw(i)` puts frame i on the poster canvas. */
  function sheetOf(count: number, columns: number, cellWidth: number, draw: (i: number) => void): string {
    const cellHeight = Math.round((cellWidth * canvas.height) / canvas.width)
    const sheet = document.createElement('canvas')
    sheet.width = columns * cellWidth
    sheet.height = Math.ceil(count / columns) * cellHeight
    const g = sheet.getContext('2d')
    if (!g) throw new Error('sheet: no 2D context')
    g.imageSmoothingQuality = 'high'
    for (let i = 0; i < count; i++) {
      draw(i)
      g.drawImage(canvas, (i % columns) * cellWidth, Math.floor(i / columns) * cellHeight, cellWidth, cellHeight)
    }
    return sheet.toDataURL('image/jpeg', 0.9)
  }

  /** Draws `total` frames and encodes them. `starts(i)` marks a frame that must be a key frame. */
  async function encode(total: number, fps: number, megabits: number, draw: (i: number) => void, starts: (i: number) => boolean): Promise<Recording> {
    const width = canvas.width
    const height = canvas.height
    const base = { width, height, bitrate: megabits * 1e6, framerate: fps, avc: { format: 'avc' as const } }
    let codec = ''
    for (const candidate of CODECS) {
      const { supported } = await VideoEncoder.isConfigSupported({ ...base, codec: candidate })
      if (supported) {
        codec = candidate
        break
      }
    }
    if (!codec) throw new Error(`record: this browser encodes none of ${CODECS.join(', ')} at ${width}x${height}`)

    const target = new ArrayBufferTarget()
    const muxer = new Muxer({ target, video: { codec: 'avc', width, height, frameRate: fps }, fastStart: 'in-memory' })
    let failure: Error | null = null
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (error) => {
        failure = error
      },
    })
    encoder.configure({ ...base, codec, latencyMode: 'quality' })

    for (let i = 0; i < total; i++) {
      draw(i)
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) })
      encoder.encode(frame, { keyFrame: starts(i) || i % (fps * 2) === 0 })
      frame.close()
      if (failure) throw failure
      if (encoder.encodeQueueSize > 6) await new Promise<void>((resolve) => encoder.addEventListener('dequeue', () => resolve(), { once: true }))
    }
    await encoder.flush()
    if (failure) throw failure
    encoder.close()
    muxer.finalize()
    recorded = new Uint8Array(target.buffer)
    return { bytes: recorded.byteLength, frames: total, codec, width, height }
  }

  const api: CaptureApi = {
    cards: film.cards.map((card) => card.def.meta.slug),

    still(slug, t) {
      film.draw(film.index(slug), t)
      return canvas.toDataURL('image/png')
    },

    sheet(slug, times, columns, cellWidth) {
      const index = film.index(slug)
      return sheetOf(times.length, columns, cellWidth, (i) => film.draw(index, times[i]))
    },

    seam(slug, fps) {
      const probeCanvas = document.createElement('canvas')
      probeCanvas.width = 360
      probeCanvas.height = 540
      const probe = probeCanvas.getContext('2d', { willReadFrequently: true })
      if (!probe) throw new Error('seam: no 2D context')
      const index = film.index(slug)
      const at = (t: number): Uint8ClampedArray => {
        film.draw(index, t)
        return pixels(canvas, probe)
      }
      const last = at(LOOP - 1 / fps)
      const first = at(0)
      const midA = at(1.5)
      const midB = at(1.5 + 1 / fps)
      return { seam: meanDifference(last, first), step: meanDifference(midA, midB) }
    },

    record(slugs, fps, megabits) {
      const perCard = Math.round(LOOP * fps)
      const indices = slugs.map((slug) => film.index(slug))
      return encode(
        perCard * slugs.length,
        fps,
        megabits,
        (i) => film.draw(indices[Math.floor(i / perCard)], (i % perCard) / fps),
        (i) => i % perCard === 0,
      )
    },

    reelSeconds: REEL_SECONDS,

    reelStill(T) {
      reel.draw(T)
      return canvas.toDataURL('image/png')
    },

    reelSheet(times, columns, cellWidth) {
      return sheetOf(times.length, columns, cellWidth, (i) => reel.draw(times[i]))
    },

    recordReel(fps, megabits) {
      return encode(Math.round(REEL_SECONDS * fps), fps, megabits, (i) => reel.draw(i / fps), () => false)
    },

    reelSteps(fps) {
      const probeCanvas = document.createElement('canvas')
      probeCanvas.width = 180
      probeCanvas.height = 270
      const probe = probeCanvas.getContext('2d', { willReadFrequently: true })
      if (!probe) throw new Error('reelSteps: no 2D context')
      const total = Math.round(REEL_SECONDS * fps)
      const steps: number[] = []
      let before: Uint8ClampedArray | null = null
      for (let i = 0; i < total; i++) {
        reel.draw(i / fps)
        const now = pixels(canvas, probe)
        if (before) steps.push(meanDifference(before, now))
        before = now
      }
      return steps
    },

    cost(runs, filmTimes) {
      const time = (work: (i: number) => void): number => {
        const start = performance.now()
        for (let i = 0; i < runs; i++) work(i)
        return (performance.now() - start) / runs
      }
      const cards = film.cards
      const at = (i: number): number => 2.5 + (i % 90) / 60
      const update = time((i) => {
        const { scene } = cards[i % cards.length]
        scene.kit.begin()
        scene.update(at(i))
        scene.kit.end()
      })
      const render = time((i) => {
        const { scene } = cards[i % cards.length]
        scene.kit.begin()
        scene.update(at(i))
        scene.kit.end()
        film.world.render(scene.kit.scene)
      })
      film.poster.frame()
      const stage = time((i) => void film.poster.stage(cards[i % cards.length], at(i)))
      const draw = time((i) => film.draw(i % cards.length, at(i)))
      const reelCost: Record<string, number> = {}
      for (const T of filmTimes) reelCost[String(T)] = time((i) => reel.draw(T + i / 600))
      return { update, render, stage, draw, film: reelCost }
    },

    chunkCount() {
      return Math.ceil(recorded.byteLength / CHUNK)
    },

    chunk(index) {
      const slice = recorded.subarray(index * CHUNK, (index + 1) * CHUNK)
      let binary = ''
      for (let i = 0; i < slice.length; i += 0x8000) binary += String.fromCharCode(...slice.subarray(i, i + 0x8000))
      return btoa(binary)
    },
  }
  window.__film = api
}
