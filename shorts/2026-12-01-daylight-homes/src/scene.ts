import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { SceneHandle, Stage } from './stage'
import { sunPosition } from './sun'
import house from './assets/house.json'
import houseUrl from './assets/house.glb?url'
import skyUrl from './assets/house-sky.webp?url'

export interface DaylightScene extends SceneHandle {
  /** Puts the sun where it stands at a solar hour, for a declination in degrees. */
  setSun(hour: number, declination: number): void
}

/** The look of the model, grouped by what the viewer perceives. */
const LOOK = {
  sun: { strength: 3.2, softness: 7 },
  sky: { strength: 0.96, bounce: 0.6 },
  table: { shadow: 0x18243a, opacity: 0.3 },
  camera: { drift: 0.05, parallaxAzimuth: 0.035, parallaxElevation: 0.02 },
  // Half-widths of the model as the camera sees it, used to fit it into the part of the page it may fill.
  extent: { across: 8.5, up: 4.9 },
} as const

const SHINY = new Set(['glass', 'water'])
const SUN_DISTANCE = 46
const SHADOW_REACH = 25

/**
 * Loads the model and its baked sky light, then builds the scene around them.
 * `onFrame` runs once before every drawn frame with the seconds since the last one.
 * `match` holds the camera exactly where the Blender stills were taken, for comparing the two.
 */
export async function createScene(
  stage: Stage,
  onFrame: (delta: number) => void,
  match: boolean,
): Promise<DaylightScene> {
  const renderer = stage.renderer
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(resource: T): T => {
    disposables.push(resource)
    return resource
  }

  const [gltf, sky] = await Promise.all([
    new GLTFLoader().loadAsync(houseUrl),
    new THREE.TextureLoader().loadAsync(skyUrl),
  ])
  track(sky)
  // The baked sky light uses the model's own texture coordinates, which glTF stores top-down.
  sky.flipY = false
  sky.channel = 0
  sky.colorSpace = THREE.NoColorSpace

  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  // Variance shadows blur into a smooth edge, where the default filter shows grain at this softness.
  renderer.shadowMap.type = THREE.VSMShadowMap
  // Shadows only move when the sun does, so the map is redrawn on request.
  renderer.shadowMap.autoUpdate = false
  renderer.debug.checkShaderErrors = import.meta.env.DEV

  const scene = new THREE.Scene()
  const palette: Record<string, string> = house.palette
  const model = gltf.scene
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return
    const colour = palette[node.name]
    if (!colour) throw new Error(`house.json has no colour for the part "${node.name}"`)
    track(node.geometry as THREE.BufferGeometry)
    node.material = track(
      new THREE.MeshStandardMaterial({
        color: colour,
        roughness: SHINY.has(node.name) ? 0.35 : 0.9,
        metalness: 0,
        // Soft light from the whole sky, baked in Blender: it darkens corners and the ground by walls.
        aoMap: sky,
      }),
    )
    node.castShadow = true
    node.receiveShadow = true
  })
  scene.add(model)

  // The table the model stands on is the page itself. Only the shadows that fall on it are drawn.
  const tableGeometry = track(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2))
  const tableMaterial = track(new THREE.ShadowMaterial({ color: LOOK.table.shadow, opacity: LOOK.table.opacity }))
  const table = new THREE.Mesh(tableGeometry, tableMaterial)
  table.position.y = -0.25
  table.receiveShadow = true
  scene.add(table)

  const sun = new THREE.DirectionalLight(0xffffff, LOOK.sun.strength)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(coarsePointer ? 1024 : 2048)
  sun.shadow.camera.left = -SHADOW_REACH
  sun.shadow.camera.right = SHADOW_REACH
  sun.shadow.camera.top = SHADOW_REACH
  sun.shadow.camera.bottom = -SHADOW_REACH
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = SUN_DISTANCE * 2
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = LOOK.sun.softness
  sun.shadow.blurSamples = 16
  track(sun.shadow)
  scene.add(sun, sun.target)

  // The sky lights every surface by how much of the sky it can see, which is what the baked map holds.
  const skyLight = new THREE.AmbientLight(0xffffff, LOOK.sky.strength)
  // Sunlit ground throws warm light back up at walls and the undersides of roofs.
  const bounce = new THREE.HemisphereLight(0x000000, 0xffffff, LOOK.sky.bounce)
  scene.add(skyLight, bounce)

  const view = house.camera
  const camera = new THREE.PerspectiveCamera(view.fov, 1, 4, 260)
  const target = new THREE.Vector3(view.target[0], view.target[1], view.target[2])
  let distance = view.distance

  const pointer = new THREE.Vector2()
  const pointerEased = new THREE.Vector2()
  const followsPointer =
    !match && !stage.reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const onPointerMove = (event: PointerEvent): void => {
    pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
  }
  if (followsPointer) window.addEventListener('pointermove', onPointerMove, { passive: true })

  function placeCamera(azimuth: number, elevation: number): void {
    camera.position.set(
      target.x + distance * Math.sin(azimuth) * Math.cos(elevation),
      target.y + distance * Math.sin(elevation),
      target.z + distance * Math.cos(azimuth) * Math.cos(elevation),
    )
    camera.lookAt(target)
  }

  function setSun(hour: number, declination: number): void {
    const position = sunPosition(hour, house.latitude, declination)
    const [x, y, z] = position.direction
    const height = Math.max(y, 0)
    // Low sun is warmer and weaker, because it shines through more air.
    const warmth = 1 - Math.min(height / 0.55, 1)
    sun.position.set(x * SUN_DISTANCE, y * SUN_DISTANCE, z * SUN_DISTANCE)
    sun.color.setRGB(1, 0.96 - 0.2 * warmth, 0.9 - 0.42 * warmth)
    sun.intensity = LOOK.sun.strength * ((2.2 + 0.5 * Math.min(height / 0.6, 1)) / 2.7)
    // The sky turns from blue to a soft pink as the sun drops; the ground throws back the sun's colour.
    skyLight.color.setRGB(0.74 + 0.16 * warmth, 0.83, 1 - 0.1 * warmth)
    bounce.groundColor.copy(sun.color).multiplyScalar(0.65 * Math.min(height / 0.5, 1))
    // A low sun lights flat ground weakly, so the exposure opens up a little, as an eye would.
    renderer.toneMappingExposure = match ? 1 : 1 + 0.35 * warmth
    renderer.shadowMap.needsUpdate = true
    stage.requestRender()
  }

  return {
    scene,
    camera,
    setSun,
    update({ time, delta }) {
      onFrame(delta)
      const ease = 1 - Math.exp(-delta * 3)
      pointerEased.x += (pointer.x - pointerEased.x) * ease
      pointerEased.y += (pointer.y - pointerEased.y) * ease
      const drift = match || stage.reducedMotion ? 0 : Math.sin(time * 0.17) * LOOK.camera.drift
      placeCamera(
        view.azimuth + drift - pointerEased.x * LOOK.camera.parallaxAzimuth,
        view.elevation + pointerEased.y * LOOK.camera.parallaxElevation,
      )
    },
    resize(width, height) {
      const aspect = width / height
      camera.aspect = aspect
      if (match) {
        distance = view.distance
        camera.clearViewOffset()
        camera.updateProjectionMatrix()
        return
      }
      const upright = aspect < 0.9
      // The part of the hero the model may fill, and where its centre sits. The rest is for the words.
      const regionWidth = upright ? 0.94 : 0.58
      const regionHeight = upright ? 0.4 : 0.7
      const shiftRight = upright ? 0 : 0.17 * width
      const shiftDown = upright ? 0.02 * height : -0.02 * height
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(view.fov) / 2)
      distance = Math.max(
        LOOK.extent.across / (tanHalf * aspect * regionWidth),
        LOOK.extent.up / (tanHalf * regionHeight),
      )
      // Moving the view window left and up moves the picture right and down by the same amount.
      camera.setViewOffset(width, height, -shiftRight, -shiftDown, width, height)
    },
    dispose() {
      if (followsPointer) window.removeEventListener('pointermove', onPointerMove)
      for (const resource of disposables) resource.dispose()
    },
  }
}
