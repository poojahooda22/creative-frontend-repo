// One WebGL2 context draws every card's back (the foil) and each draw is copied straight into that back's own
// 2D canvas, so any number of cards share a single context and never
// reach the browser's limit on live WebGL contexts.
import VERT from './holo.vert'
import FRAG from './holo.frag'

export interface FaceDraw {
  /** Pointer in face uv (0..1, y down). */
  pointer: readonly [number, number]
  /** How far the face is turned, about -1..1 on each axis. */
  tilt: readonly [number, number]
  time: number
  seed: number
  /** 0..1, how much the pointer is on this face. */
  glare: number
}

const UNIFORMS = ['uRes', 'uPointer', 'uTilt', 'uTime', 'uSeed', 'uGlare'] as const
type UniformName = (typeof UNIFORMS)[number]

export class HoloRenderer {
  private readonly canvas = document.createElement('canvas')
  private gl: WebGL2RenderingContext | null = null
  private uniforms: Partial<Record<UniformName, WebGLUniformLocation | null>> = {}
  private lost = false
  private readonly contexts = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>()

  constructor() {
    this.canvas.addEventListener('webglcontextlost', this.onLost)
    this.canvas.addEventListener('webglcontextrestored', this.onRestored)
    this.init()
  }

  /** False when WebGL2 is missing or its context is lost: the faces keep their CSS fallback. */
  get ready(): boolean {
    return this.gl !== null && !this.lost
  }

  private readonly onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
  }

  private readonly onRestored = () => {
    this.lost = false
    this.init()
  }

  private init(): void {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false })
    if (!gl) {
      this.gl = null
      return
    }
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('holo: could not create a shader')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(`holo: shader did not compile: ${gl.getShaderInfoLog(shader) ?? ''}`)
      }
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`holo: program did not link: ${gl.getProgramInfoLog(program) ?? ''}`)
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    this.uniforms = {}
    for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name)
    this.gl = gl
  }

  /** Draws one face into its target canvas (sized in device px). Returns false when nothing was drawn. */
  draw(target: HTMLCanvasElement, face: FaceDraw): boolean {
    const gl = this.gl
    if (!gl || this.lost) return false
    const w = target.width
    const h = target.height
    if (w === 0 || h === 0) return false
    if (this.canvas.width < w || this.canvas.height < h) {
      this.canvas.width = Math.max(this.canvas.width, w)
      this.canvas.height = Math.max(this.canvas.height, h)
    }
    const u = this.uniforms
    // Draw in the canvas's bottom-left corner (WebGL's origin), then copy that corner out.
    gl.viewport(0, 0, w, h)
    gl.uniform2f(u.uRes ?? null, w, h)
    gl.uniform2f(u.uPointer ?? null, face.pointer[0], face.pointer[1])
    gl.uniform2f(u.uTilt ?? null, face.tilt[0], face.tilt[1])
    gl.uniform1f(u.uTime ?? null, face.time)
    gl.uniform1f(u.uSeed ?? null, face.seed)
    gl.uniform1f(u.uGlare ?? null, face.glare)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    let ctx = this.contexts.get(target)
    if (!ctx) {
      const made = target.getContext('2d')
      if (!made) return false
      ctx = made
      this.contexts.set(target, ctx)
    }
    ctx.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h)
    return true
  }

  dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext()
    this.gl = null
  }
}
