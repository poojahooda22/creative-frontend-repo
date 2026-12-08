import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { SceneHandle, Stage } from './stage'
import {
  CLUSTER_RADIUS,
  CORNER_RADIUS,
  DISPLAY_HEIGHT,
  FORMATIONS,
  TILES,
  buildRimGeometry,
  buildTileGeometry,
  haloPolygon,
} from './tiles'
import type { Pose, TileSpec } from './tiles'
import rimVertex from './shaders/rim.vert'
import rimFragment from './shaders/rim.frag'
import haloVertex from './shaders/halo.vert'
import haloFragment from './shaders/halo.frag'
import displayVertex from './shaders/display.vert'
import displayFragment from './shaders/display.frag'

export interface SceneOptions {
  /** Index of the formation to open on. */
  product: number
  /** Skip every animation and hold one fixed frame. Used for repeatable screenshots. */
  still: boolean
  /** Draw the bloom pass. Off shows the scene with no post effect. */
  bloom: boolean
}

export interface UnderglowScene extends SceneHandle {
  /** Sends the tiles to the formation of the given product. */
  setProduct(index: number): void
}

/** The look of the piece, grouped by what the viewer perceives. */
const LOOK = {
  camera: {
    fov: 24,
    azimuth: -0.62,
    elevation: 0.6,
    targetHeight: 0.2,
    drift: 0.02,
    parallaxAzimuth: 0.05,
    parallaxElevation: 0.028,
  },
  light: { key: 2.1, fill: 0.26, environment: 0.16, exposure: 1 },
  surface: { tile: 0xccd0d6, displayBody: 0x17181b, floor: 0x5a5d66, ground: 0x15161a },
  glow: {
    color: new THREE.Color().setRGB(0.34, 0.47, 1),
    rim: 3.4,
    catchLight: 0.7,
    halo: 0.4,
    display: 2.2,
  },
  bloom: { strength: 0.42, radius: 0.45, threshold: 1 },
  motion: { travel: 1.05, perUnit: 0.14, stagger: 0.07, hop: 0.6, lane: 0.16, tilt: 0.14 },
} as const

const FLOOR_RADIUS = 30
const POOL_WIDTH = 3.6
const POOL_EDGE = 0.1
const HALO_REACH = 2
const STILL_TIME = 4
const UP = new THREE.Vector3(0, 1, 0)

interface NumberUniform {
  value: number
}

interface Tile {
  spec: TileSpec
  group: THREE.Group
  halo: THREE.Mesh
  rimIntensity: NumberUniform
  catchLight: NumberUniform
  haloIntensity: NumberUniform
  haloSpread: NumberUniform
  from: Pose
  to: Pose
  /** Signed turn from `from.yaw` to `to.yaw` along the short way round. */
  turn: number
  /** 0 at `from`, 1 at `to`. */
  progress: number
  hop: number
  tiltAxis: THREE.Vector3
  glow: number
  flash: number
}

function shortestTurn(from: number, to: number): number {
  const full = Math.PI * 2
  return ((((to - from + Math.PI) % full) + full) % full) - Math.PI
}

/** Writes where the tile is right now into `out`, so the frame loop can reuse one object. */
function evaluate(tile: Tile, out: Pose): Pose {
  const e = tile.progress
  out.x = THREE.MathUtils.lerp(tile.from.x, tile.to.x, e)
  out.z = THREE.MathUtils.lerp(tile.from.z, tile.to.z, e)
  out.y = THREE.MathUtils.lerp(tile.from.y, tile.to.y, e) + Math.sin(Math.PI * e) * tile.hop
  out.yaw = tile.from.yaw + tile.turn * e
  return out
}

/** Shader settings for light that is added to the frame without touching its alpha. */
const ADDITIVE = {
  glslVersion: THREE.GLSL3,
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const

export function createScene(stage: Stage, options: SceneOptions): UnderglowScene {
  if (!Number.isInteger(options.product) || options.product < 0 || options.product >= FORMATIONS.length) {
    throw new RangeError(`No formation for product ${options.product}`)
  }

  const renderer = stage.renderer
  const instant = stage.reducedMotion || options.still
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(resource: T): T => {
    disposables.push(resource)
    return resource
  }

  // Phones start at a lower pixel ratio and fewer samples. The governor below can lower it further.
  if (coarsePointer) stage.setPixelRatio(1.5)

  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = LOOK.light.exposure
  // Reading every shader's compile log holds up the first frame, so it is only done while developing.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // Shadows only change while tiles move, so the map is redrawn on request.
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(LOOK.surface.ground)

  const camera = new THREE.PerspectiveCamera(LOOK.camera.fov, 1, 2, 90)
  const cameraTarget = new THREE.Vector3(0, LOOK.camera.targetHeight, 0)
  let cameraDistance = 12

  // Soft reflections for the tile edges.
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = track(pmrem.fromScene(room, 0.04))
  scene.environment = environment.texture
  scene.environmentIntensity = LOOK.light.environment
  room.dispose()
  pmrem.dispose()

  const key = new THREE.DirectionalLight(0xffffff, LOOK.light.key)
  // From behind and to the left, so tops are brightest and the walls facing the viewer differ.
  key.position.set(-4.5, 8, -3.5)
  key.castShadow = true
  key.shadow.mapSize.setScalar(coarsePointer ? 768 : 1024)
  key.shadow.camera.left = -3.6
  key.shadow.camera.right = 3.6
  key.shadow.camera.top = 3.6
  key.shadow.camera.bottom = -3.6
  key.shadow.camera.near = 2
  key.shadow.camera.far = 18
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02
  key.shadow.radius = 6
  track(key.shadow)
  scene.add(key, key.target)
  scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x16171b, LOOK.light.fill))

  // The floor is one matte disc. Its vertex colours paint a pool of light under the tiles, and its
  // rings are packed towards the centre so the falloff stays smooth where it changes fastest.
  const floorGeometry = track(new THREE.RingGeometry(0.0001, FLOOR_RADIUS, 96, 40))
  const floorPosition = floorGeometry.getAttribute('position')
  const floorColors = new Float32Array(floorPosition.count * 3)
  for (let i = 0; i < floorPosition.count; i++) {
    const x = floorPosition.getX(i)
    const y = floorPosition.getY(i)
    const radius = Math.hypot(x, y)
    const packed = FLOOR_RADIUS * Math.pow(radius / FLOOR_RADIUS, 1.8)
    const scale = radius > 0 ? packed / radius : 0
    floorPosition.setXY(i, x * scale, y * scale)
    const pool = POOL_EDGE + (1 - POOL_EDGE) * Math.exp(-((packed / POOL_WIDTH) ** 2))
    floorColors.set([pool, pool, pool], i * 3)
  }
  floorGeometry.setAttribute('color', new THREE.BufferAttribute(floorColors, 3))
  floorGeometry.rotateX(-Math.PI / 2)
  const floorMaterial = track(
    new THREE.MeshStandardMaterial({
      color: LOOK.surface.floor,
      roughness: 0.94,
      metalness: 0,
      vertexColors: true,
    }),
  )
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.receiveShadow = true
  scene.add(floor)

  // Two long seams in the floor. They run through the gaps of the opening formation.
  const seamGeometry = track(new THREE.PlaneGeometry(2 * FLOOR_RADIUS, 0.014).rotateX(-Math.PI / 2))
  const seamMaterial = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04, depthWrite: false }),
  )
  const seamAcross = new THREE.Mesh(seamGeometry, seamMaterial)
  seamAcross.position.set(0, 0.001, 0.535)
  const seamAlong = new THREE.Mesh(seamGeometry, seamMaterial)
  seamAlong.position.set(-0.535, 0.001, 0)
  seamAlong.rotation.y = Math.PI / 2
  seamAcross.renderOrder = -1
  seamAlong.renderOrder = -1
  scene.add(seamAcross, seamAlong)

  const uTime: NumberUniform = { value: 0 }
  const uGlowColor = { value: LOOK.glow.color }
  /** Master level of every strip, 0 while the piece is still dark. */
  const glowLevel: NumberUniform = { value: instant ? 1 : 0 }

  const display = {
    uFrom: { value: instant ? options.product : -1 },
    uTo: { value: options.product },
    uMix: { value: instant ? 1 : 0 },
  }

  const bodyGeometries = new Map<TileSpec['kind'], THREE.BufferGeometry>()
  const rimGeometries = new Map<number, THREE.BufferGeometry>()
  const haloGeometry = track(new THREE.PlaneGeometry(2 * HALO_REACH, 2 * HALO_REACH).rotateX(-Math.PI / 2))
  const displayGeometry = track(new THREE.PlaneGeometry(0.7, 0.7).rotateX(-Math.PI / 2))

  const tiles: Tile[] = TILES.map((spec, index) => {
    let bodyGeometry = bodyGeometries.get(spec.kind)
    if (!bodyGeometry) {
      bodyGeometry = track(buildTileGeometry(spec))
      bodyGeometries.set(spec.kind, bodyGeometry)
    }
    let rimGeometry = rimGeometries.get(spec.footprint.length)
    if (!rimGeometry) {
      rimGeometry = track(buildRimGeometry(spec))
      rimGeometries.set(spec.footprint.length, rimGeometry)
    }

    const catchLight: NumberUniform = { value: 0 }
    const bodyMaterial = track(
      new THREE.MeshStandardMaterial({
        color: spec.kind === 'display' ? LOOK.surface.displayBody : LOOK.surface.tile,
        roughness: spec.kind === 'display' ? 0.75 : 0.62,
        metalness: 0,
      }),
    )
    // The strip under the tile lights the tile's own lower edge. This adds that light to the
    // standard material, strongest at the base and gone a short way up the wall.
    bodyMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uGlowColor = uGlowColor
      shader.uniforms.uCatchLight = catchLight
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vTileY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTileY = position.y;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vTileY;\nuniform vec3 uGlowColor;\nuniform float uCatchLight;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowColor * uCatchLight * exp(-max(vTileY, 0.0) * 34.0);',
        )
    }
    bodyMaterial.customProgramCacheKey = () => 'underglow-tile-body'
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
    body.castShadow = true
    body.receiveShadow = true

    const rimIntensity: NumberUniform = { value: 0 }
    const rimMaterial = track(
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        vertexShader: rimVertex,
        fragmentShader: rimFragment,
        uniforms: {
          uColor: uGlowColor,
          uIntensity: rimIntensity,
          uTime,
          uPhase: { value: index / TILES.length },
        },
      }),
    )
    const rim = new THREE.Mesh(rimGeometry, rimMaterial)

    const group = new THREE.Group()
    group.add(body, rim)

    if (spec.kind === 'display') {
      const faceMaterial = track(
        new THREE.ShaderMaterial({
          ...ADDITIVE,
          vertexShader: displayVertex,
          fragmentShader: displayFragment,
          uniforms: {
            uTime,
            uFrom: display.uFrom,
            uTo: display.uTo,
            uMix: display.uMix,
            uColor: uGlowColor,
            uGain: { value: LOOK.glow.display },
          },
        }),
      )
      const face = new THREE.Mesh(displayGeometry, faceMaterial)
      face.position.y = DISPLAY_HEIGHT + 0.002
      group.add(face)
    }

    const polygon = haloPolygon(spec)
    const haloIntensity: NumberUniform = { value: 0 }
    const haloSpread: NumberUniform = { value: 0.12 }
    const haloMaterial = track(
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        vertexShader: haloVertex,
        fragmentShader: haloFragment,
        uniforms: {
          // The shader always reads four corners. A triangle repeats its last one.
          uPolygon: { value: [0, 1, 2, 3].map((corner) => polygon[Math.min(corner, polygon.length - 1)]) },
          uCount: { value: polygon.length },
          uRadius: { value: CORNER_RADIUS },
          uReach: { value: HALO_REACH },
          uColor: uGlowColor,
          uIntensity: haloIntensity,
          uSpread: haloSpread,
        },
      }),
    )
    const halo = new THREE.Mesh(haloGeometry, haloMaterial)
    halo.position.y = 0.0015
    scene.add(group, halo)

    const rest = FORMATIONS[options.product].poses[index]
    return {
      spec,
      group,
      halo,
      rimIntensity,
      catchLight,
      haloIntensity,
      haloSpread,
      from: rest,
      to: rest,
      turn: 0,
      progress: 1,
      hop: 0,
      tiltAxis: new THREE.Vector3(),
      glow: FORMATIONS[options.product].glow[index],
      flash: 0,
    }
  })

  // Drawing goes scene -> bloom on the bright strips -> tone mapping and display colour.
  const composer = track(
    new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: coarsePointer ? 2 : 4 }),
    ),
  )
  const renderPass = track(new RenderPass(scene, camera))
  const bloomPass = track(
    new UnrealBloomPass(new THREE.Vector2(1, 1), LOOK.bloom.strength, LOOK.bloom.radius, LOOK.bloom.threshold),
  )
  bloomPass.enabled = options.bloom
  const outputPass = track(new OutputPass())
  composer.addPass(renderPass)
  composer.addPass(bloomPass)
  composer.addPass(outputPass)

  let current = options.product
  let flight: gsap.core.Timeline | null = null
  let intro: gsap.core.Timeline | null = null
  let shadowsStale = true

  // The tiles drop into place and the strips come on. Skipped when nothing should move.
  if (!instant) {
    intro = gsap.timeline()
    FORMATIONS[current].order.forEach((tileIndex, slot) => {
      const tile = tiles[tileIndex]
      tile.from = { ...tile.to, y: tile.to.y + 1.5, yaw: tile.to.yaw + 0.5 }
      tile.turn = -0.5
      tile.progress = 0
      intro?.to(tile, { progress: 1, duration: 1.25, ease: 'power3.out' }, 0.15 + slot * 0.08)
    })
    intro.to(glowLevel, { value: 1, duration: 1.6, ease: 'power2.out' }, 0.75)
    intro.to(display.uMix, { value: 1, duration: 1.1, ease: 'power2.inOut' }, 1)
  }

  const pointer = new THREE.Vector2()
  const pointerEased = new THREE.Vector2()
  const followsPointer = !instant && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const onPointerMove = (event: PointerEvent): void => {
    pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
  }
  if (followsPointer) window.addEventListener('pointermove', onPointerMove, { passive: true })

  const tilt = new THREE.Quaternion()
  const framePose: Pose = { x: 0, z: 0, y: 0, yaw: 0 }
  function placeTile(tile: Tile): void {
    const pose = evaluate(tile, framePose)
    tile.group.position.set(pose.x, pose.y, pose.z)
    tile.group.quaternion.setFromAxisAngle(UP, pose.yaw)
    if (tile.tiltAxis.lengthSq() > 0) {
      // Lean into the move on the way out and back out of it on the way in.
      tilt.setFromAxisAngle(tile.tiltAxis, Math.sin(2 * Math.PI * tile.progress) * LOOK.motion.tilt)
      tile.group.quaternion.premultiply(tilt)
    }
    tile.halo.position.x = pose.x
    tile.halo.position.z = pose.z
    tile.halo.rotation.y = pose.yaw
    const strength = glowLevel.value * tile.glow
    tile.rimIntensity.value = LOOK.glow.rim * strength * (1 + 0.9 * tile.flash)
    tile.catchLight.value = LOOK.glow.catchLight * strength * (1 + 0.6 * tile.flash)
    // The higher the tile, the wider and fainter its light lands on the floor.
    tile.haloIntensity.value = (LOOK.glow.halo * strength * (1 + 0.9 * tile.flash)) / (1 + (pose.y / 0.32) ** 2)
    tile.haloSpread.value = 0.12 + 0.5 * pose.y
  }

  function setProduct(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= FORMATIONS.length) {
      throw new RangeError(`No formation for product ${index}`)
    }
    if (index === current) return
    current = index
    const formation = FORMATIONS[index]
    intro?.kill()
    intro = null
    flight?.kill()
    flight = null

    // Every tile leaves from wherever it is right now, so a new choice can interrupt a move.
    const starts = tiles.map((tile) => evaluate(tile, { x: 0, z: 0, y: 0, yaw: 0 }))
    const stackedAtStart = starts.some((pose) => pose.y > 0.01)
    tiles.forEach((tile, tileIndex) => {
      tile.from = starts[tileIndex]
      tile.to = formation.poses[tileIndex]
      tile.turn = shortestTurn(tile.from.yaw, tile.to.yaw)
      tile.flash = 0
    })

    if (instant) {
      tiles.forEach((tile, tileIndex) => {
        tile.progress = 1
        tile.hop = 0
        tile.tiltAxis.set(0, 0, 0)
        tile.glow = formation.glow[tileIndex]
      })
      glowLevel.value = 1
      display.uFrom.value = index
      display.uTo.value = index
      display.uMix.value = 1
      shadowsStale = true
      stage.requestRender()
      return
    }

    const timeline = gsap.timeline()
    flight = timeline
    timeline.to(glowLevel, { value: 1, duration: 0.8, ease: 'power2.out' }, 0)
    display.uFrom.value = display.uMix.value > 0.5 ? display.uTo.value : display.uFrom.value
    display.uTo.value = index
    display.uMix.value = 0
    timeline.to(display.uMix, { value: 1, duration: 0.9, ease: 'power2.inOut' }, 0.25)

    formation.order.forEach((tileIndex, slot) => {
      const tile = tiles[tileIndex]
      const dx = tile.to.x - tile.from.x
      const dz = tile.to.z - tile.from.z
      const distance = Math.hypot(dx, dz)
      // Tiles that sit on others land last. Tiles under others wait for the top to clear.
      let delay = slot * LOOK.motion.stagger
      if (tile.to.y > 0.01) delay += 0.3
      if (stackedAtStart && tile.from.y <= 0.01) delay += 0.2
      const duration = LOOK.motion.travel + LOOK.motion.perUnit * distance
      tile.progress = 0
      // Each tile flies in its own lane of height so paths that cross do not meet.
      tile.hop = LOOK.motion.hop + LOOK.motion.lane * slot
      if (distance > 0.05) tile.tiltAxis.set(dz / distance, 0, -dx / distance)
      else tile.tiltAxis.set(0, 0, 0)
      timeline.to(tile, { progress: 1, duration, ease: 'power3.inOut' }, delay)
      timeline.to(tile, { glow: formation.glow[tileIndex], duration: 0.8, ease: 'power2.out' }, delay)
      // The strip flares as the tile touches down.
      const touchdown = delay + duration * 0.9
      timeline.to(tile, { flash: 1, duration: 0.14, ease: 'power2.out' }, touchdown)
      timeline.to(tile, { flash: 0, duration: 0.7, ease: 'power2.out' }, touchdown + 0.14)
    })
  }

  // Lowers the pixel ratio when frames run long, so a slow GPU trades sharpness for smoothness.
  let sampledTime = 0
  let sampledFrames = 0
  function governQuality(time: number, delta: number): void {
    if (instant || time < 2.5 || delta <= 0 || delta > 0.1) return
    sampledTime += delta
    sampledFrames += 1
    if (sampledFrames < 90) return
    const average = sampledTime / sampledFrames
    sampledTime = 0
    sampledFrames = 0
    const ratio = renderer.getPixelRatio()
    if (average > 1 / 48 && ratio > 1) stage.setPixelRatio(Math.max(1, ratio - 0.25))
  }

  return {
    scene,
    camera,
    setProduct,
    update({ time, delta }) {
      const now = options.still ? STILL_TIME : time
      uTime.value = now

      let moving = false
      for (const tile of tiles) {
        if (tile.progress > 0 && tile.progress < 1) moving = true
        placeTile(tile)
      }
      if (moving || shadowsStale) renderer.shadowMap.needsUpdate = true
      // One more redraw on the frame after the last tile lands, so the shadows match the rest pose.
      shadowsStale = moving

      const ease = 1 - Math.exp(-delta * 3.5)
      pointerEased.x += (pointer.x - pointerEased.x) * ease
      pointerEased.y += (pointer.y - pointerEased.y) * ease
      const drift = instant ? 0 : Math.sin(now * 0.21) * LOOK.camera.drift
      const azimuth = LOOK.camera.azimuth + drift - pointerEased.x * LOOK.camera.parallaxAzimuth
      const elevation = LOOK.camera.elevation + pointerEased.y * LOOK.camera.parallaxElevation
      camera.position.set(
        cameraTarget.x + cameraDistance * Math.sin(azimuth) * Math.cos(elevation),
        cameraTarget.y + cameraDistance * Math.sin(elevation),
        cameraTarget.z + cameraDistance * Math.cos(azimuth) * Math.cos(elevation),
      )
      camera.lookAt(cameraTarget)

      governQuality(time, delta)
    },
    render() {
      composer.render()
    },
    resize(width, height) {
      const aspect = width / height
      const portrait = aspect < 0.9
      // The part of the frame the tiles may fill, and where its centre sits. The rest is for the page.
      const regionWidth = portrait ? 0.94 : 0.56
      const regionHeight = portrait ? 0.44 : 0.84
      const shiftRight = portrait ? 0 : 0.19 * width
      const shiftDown = portrait ? -0.07 * height : 0.02 * height
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(LOOK.camera.fov) / 2)
      const halfAcross = Math.atan(tanHalf * aspect * regionWidth)
      const halfUp = Math.atan(tanHalf * regionHeight)
      cameraDistance = CLUSTER_RADIUS / Math.sin(Math.min(halfAcross, halfUp))
      camera.aspect = aspect
      // Moving the view window left and up moves the picture right and down by the same amount.
      camera.setViewOffset(width, height, -shiftRight, -shiftDown, width, height)
      composer.setPixelRatio(renderer.getPixelRatio())
      composer.setSize(width, height)
    },
    dispose() {
      intro?.kill()
      flight?.kill()
      if (followsPointer) window.removeEventListener('pointermove', onPointerMove)
      for (const resource of disposables) resource.dispose()
    },
  }
}
