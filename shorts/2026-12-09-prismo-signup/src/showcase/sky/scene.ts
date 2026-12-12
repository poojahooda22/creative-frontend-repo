import * as THREE from 'three'
import type { SceneHandle, Stage } from '../../stage'
import quadVertex from '../../shaders/quad.vert'
import skyFragment from './sky.frag'
import starsVertex from './stars.vert'
import starsFragment from './stars.frag'

export const ART_WIDTH = 704
export const ART_HEIGHT = 928

// Stars measured from the reference panel: x, y in artboard px, then peak brightness (0-255).
const STARS = [
  534, 6, 210, 554, 5, 217, 207, 18, 255, 254, 55, 212, 646, 65, 215, 143, 66, 226, 271, 68, 225, 524, 69, 232, 483, 71, 247,
  493, 83, 232, 449, 84, 186, 409, 90, 220, 542, 92, 185, 415, 122, 210, 503, 123, 255, 490, 141, 239, 655, 261, 123, 30, 284,
  253, 692, 340, 220, 52, 409, 180, 658, 438, 208, 673, 443, 197, 688, 467, 226, 73, 476, 202, 676, 519, 221, 646, 539, 255,
  291, 555, 255, 218, 562, 164, 288, 566, 229, 50, 572, 169, 370, 572, 197, 332, 602, 149, 363, 603, 255, 340, 608, 215, 376,
  644, 244, 182, 645, 231, 413, 662, 202, 291, 678, 139, 198, 684, 221, 432, 688, 222, 45, 689, 223, 451, 690, 178, 355, 697,
  212, 512, 700, 207, 473, 705, 210, 694, 710, 216, 118, 714, 246, 652, 735, 164, 9, 739, 142, 693, 789, 255, 575, 793, 147,
  656, 809, 227, 9, 837, 248, 172, 864, 176, 219, 870, 112, 53, 875, 230, 81, 875, 162, 572, 892, 255, 582, 915, 169, 273, 920,
  101,
] as const

function starGeometry(): THREE.BufferGeometry {
  const count = STARS.length / 3
  const position = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const bright = new Float32Array(count)
  const phase = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const peak = STARS[i * 3 + 2]
    const b = Math.min(1, Math.max(0.25, (peak - 95) / 160))
    position.set([STARS[i * 3], STARS[i * 3 + 1], 0], i * 3)
    size[i] = 2.1 + b * 1.5
    bright[i] = b
    // Golden-ratio spacing gives every star its own phase without a random source.
    phase[i] = (i * 0.6180339887) % 1
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geometry.setAttribute('aBright', new THREE.BufferAttribute(bright, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
  return geometry
}

/** The showcase panel's sky: one full-panel shader plus the star points, cover-fitted to the panel. */
export function createSky(stage: Stage): SceneHandle {
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const shared = {
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uArtOffset: { value: new THREE.Vector2() },
    uArtScale: { value: 1 },
  }

  const quadGeometry = new THREE.PlaneGeometry(2, 2)
  const skyMaterial = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: quadVertex,
    fragmentShader: skyFragment,
    uniforms: { ...shared, uResolution: { value: new THREE.Vector2(1, 1) } },
    depthTest: false,
    depthWrite: false,
  })
  const sky = new THREE.Mesh(quadGeometry, skyMaterial)
  sky.frustumCulled = false
  scene.add(sky)

  const starsGeometry = starGeometry()
  const starsMaterial = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: starsVertex,
    fragmentShader: starsFragment,
    uniforms: { ...shared, uViewport: { value: new THREE.Vector2(1, 1) } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const stars = new THREE.Points(starsGeometry, starsMaterial)
  stars.frustumCulled = false
  stars.renderOrder = 1
  scene.add(stars)

  return {
    scene,
    camera,
    update({ time }) {
      shared.uTime.value = time
    },
    resize(width, height) {
      const pixelRatio = stage.renderer.getPixelRatio()
      const scale = Math.max(width / ART_WIDTH, height / ART_HEIGHT)
      shared.uPixelRatio.value = pixelRatio
      shared.uArtScale.value = scale
      shared.uArtOffset.value.set((width - ART_WIDTH * scale) / 2, (height - ART_HEIGHT * scale) / 2)
      // The real buffer size: three floors width x pixel ratio, and the shader flips y against it.
      stage.renderer.getDrawingBufferSize(skyMaterial.uniforms.uResolution.value)
      starsMaterial.uniforms.uViewport.value.set(width, height)
    },
    dispose() {
      quadGeometry.dispose()
      skyMaterial.dispose()
      starsGeometry.dispose()
      starsMaterial.dispose()
    },
  }
}
