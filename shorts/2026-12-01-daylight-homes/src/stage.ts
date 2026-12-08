import * as THREE from 'three'

export interface Frame {
  /** Seconds the loop has been running. Stays 0 when the viewer prefers reduced motion. */
  time: number
  delta: number
}

export interface SceneHandle {
  scene: THREE.Scene
  camera: THREE.Camera
  update?(frame: Frame): void
  resize?(width: number, height: number): void
  dispose(): void
}

const MAX_PIXEL_RATIO = 2

/**
 * Owns the renderer, the frame loop and container resizing for one short.
 * The canvas is clear where nothing is drawn, so the page shows through it.
 * With reduced motion it renders a single still frame, and again on each resize or request.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly reducedMotion: boolean
  private readonly container: HTMLElement
  private readonly observer: ResizeObserver
  private handle: SceneHandle | null = null
  private running = false
  private elapsed = 0
  private lastTime = -1

  constructor(container: HTMLElement, pixelRatioCap = MAX_PIXEL_RATIO) {
    this.container = container
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setClearAlpha(0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatioCap, MAX_PIXEL_RATIO))
    container.appendChild(this.renderer.domElement)
    this.observer = new ResizeObserver(() => this.resize())
  }

  start(handle: SceneHandle): void {
    this.handle = handle
    this.resize()
    this.observer.observe(this.container)
    this.setRunning(true)
  }

  /** Stops or restarts the frame loop, for when the canvas is off screen. */
  setRunning(running: boolean): void {
    if (this.reducedMotion || !this.handle || running === this.running) return
    this.running = running
    this.lastTime = -1
    this.renderer.setAnimationLoop(running ? (now) => this.frame(now) : null)
  }

  /** Draws one frame now. Needed with reduced motion, where no loop is running. */
  requestRender(): void {
    if (this.reducedMotion) this.render({ time: 0, delta: 0 })
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null)
    this.observer.disconnect()
    this.handle?.dispose()
    this.handle = null
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private frame(now: number): void {
    // After a pause the first frame counts no time, so nothing jumps.
    const delta = this.lastTime < 0 ? 0 : Math.min((now - this.lastTime) / 1000, 0.1)
    this.lastTime = now
    this.elapsed += delta
    this.render({ time: this.elapsed, delta })
  }

  private render(frame: Frame): void {
    if (!this.handle) return
    this.handle.update?.(frame)
    this.renderer.render(this.handle.scene, this.handle.camera)
  }

  private resize(): void {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (width === 0 || height === 0) return
    this.renderer.setSize(width, height)
    this.handle?.resize?.(width, height)
    if (this.reducedMotion) this.render({ time: 0, delta: 0 })
  }
}
