// Draws the tutor's orb on one small canvas with WebGL2.
// The platform keeps the sound of the microphone and of the voice to itself, so the orb cannot follow a
// real sound level. It follows what the page does know: which phase the conversation is in, and the
// moments new words arrive from the microphone.
import fragmentSource from './orb.frag'
import vertexSource from './orb.vert'

export type OrbMood = 'idle' | 'listening' | 'thinking' | 'speaking'

export interface Orb {
  setMood(mood: OrbMood): void
  /** New words arrived: lift the level for a moment. */
  pulse(): void
  /** Re-reads the theme colours from the page. */
  recolor(): void
  dispose(): void
}

const MAX_PIXEL_RATIO = 2

interface Target {
  level: number
  flow: number
  swirl: number
}

const MOODS: Record<OrbMood, Target> = {
  idle: { level: 0.08, flow: 0, swirl: 0 },
  listening: { level: 0.22, flow: -1, swirl: 0 },
  thinking: { level: 0.3, flow: 0, swirl: 1 },
  speaking: { level: 0.6, flow: 1, swirl: 0 },
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Orb: the shader could not be created.')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Orb: shader did not compile. ${log ?? ''}`)
  }
  return shader
}

/** A CSS colour as three numbers from 0 to 1, read through the browser so any colour syntax works. */
function readColor(probe: HTMLElement, value: string): [number, number, number] {
  probe.style.color = value
  const parts = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
  return [parts[0] / 255, parts[1] / 255, parts[2] / 255]
}

/** Starts the orb on a canvas. Returns null where WebGL2 is not available; the page then shows a still disc. */
export function createOrb(canvas: HTMLCanvasElement): Orb | null {
  const context = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!context) return null
  const gl: WebGL2RenderingContext = context

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Orb: program did not link. ${gl.getProgramInfoLog(program) ?? ''}`)
  const vao = gl.createVertexArray()

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const locations = {
    resolution: uniform('uResolution'),
    time: uniform('uTime'),
    level: uniform('uLevel'),
    flow: uniform('uFlow'),
    swirl: uniform('uSwirl'),
    deep: uniform('uDeep'),
    bright: uniform('uBright'),
    rim: uniform('uRim'),
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const probe = document.createElement('span')
  probe.hidden = true
  canvas.after(probe)

  let mood: OrbMood = 'idle'
  const now: Target = { ...MOODS.idle }
  let burst = 0
  let time = 0
  let last = -1
  let frame = 0
  let visible = true
  let lost = false
  let disposed = false

  const recolor = (): void => {
    const style = getComputedStyle(canvas)
    gl.useProgram(program)
    gl.uniform3fv(locations.deep, readColor(probe, style.getPropertyValue('--orb-deep')))
    gl.uniform3fv(locations.bright, readColor(probe, style.getPropertyValue('--orb-bright')))
    gl.uniform3fv(locations.rim, readColor(probe, style.getPropertyValue('--orb-rim')))
    if (!frame) draw()
  }

  const resize = (): void => {
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
    const width = Math.round(canvas.clientWidth * ratio)
    const height = Math.round(canvas.clientHeight * ratio)
    if (width === 0 || height === 0 || (canvas.width === width && canvas.height === height)) return
    canvas.width = width
    canvas.height = height
    if (!frame) draw()
  }

  function draw(): void {
    if (lost || disposed || canvas.width === 0) return
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.uniform2f(locations.resolution, canvas.width, canvas.height)
    gl.uniform1f(locations.time, time)
    gl.uniform1f(locations.level, Math.min(1, now.level + burst))
    gl.uniform1f(locations.flow, now.flow)
    gl.uniform1f(locations.swirl, now.swirl)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const tick = (stamp: number): void => {
    frame = 0
    if (last < 0) last = stamp
    // A long gap means the tab was away; do not jump the motion forward by it.
    const delta = Math.min((stamp - last) / 1000, 0.1)
    last = stamp
    time += delta
    const target = MOODS[mood]
    const ease = 1 - Math.exp(-delta * 5)
    // Speech rises and falls; a steady level would read as a hum.
    const cadence = mood === 'speaking' ? 0.22 * Math.sin(time * 7.3) * Math.sin(time * 2.1) : 0
    now.level += (target.level + cadence - now.level) * ease
    now.flow += (target.flow - now.flow) * ease
    now.swirl += (target.swirl - now.swirl) * ease
    burst *= Math.exp(-delta * 3.5)
    draw()
    schedule()
  }

  function schedule(): void {
    if (frame || disposed || lost || !visible || reducedMotion.matches) return
    frame = requestAnimationFrame(tick)
  }

  /** With reduced motion there is no loop: the orb shows each mood as one still frame. */
  const still = (): void => {
    Object.assign(now, MOODS[mood])
    burst = 0
    draw()
  }

  const onMotionChange = (): void => {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame)
      frame = 0
      still()
    } else schedule()
  }
  const onVisibility = (): void => {
    visible = document.visibilityState === 'visible'
    schedule()
  }
  const onLost = (event: Event): void => {
    event.preventDefault()
    lost = true
    cancelAnimationFrame(frame)
    frame = 0
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  reducedMotion.addEventListener('change', onMotionChange)
  document.addEventListener('visibilitychange', onVisibility)
  canvas.addEventListener('webglcontextlost', onLost)

  resize()
  recolor()
  if (reducedMotion.matches) still()
  else schedule()

  return {
    setMood(next) {
      mood = next
      if (reducedMotion.matches) still()
    },
    pulse() {
      if (!reducedMotion.matches) burst = Math.min(0.6, burst + 0.28)
    },
    recolor,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      reducedMotion.removeEventListener('change', onMotionChange)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onLost)
      probe.remove()
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      gl.deleteVertexArray(vao)
    },
  }
}
