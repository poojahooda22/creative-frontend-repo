// GLSL shared by the map's vertex and fragment shaders, prepended in scene.ts.

/** Map metres to CSS px: around uCenter, turned by uRot, scaled by uScale, placed at uFocus. */
export const VIEW = /* glsl */ `
uniform vec2 uCenter;
uniform vec2 uFocus;
uniform float uScale;
uniform vec2 uRot;
uniform vec2 uViewport;

vec2 toScreen(vec2 m) {
  vec2 d = m - uCenter;
  return uFocus + vec2(uRot.x * d.x - uRot.y * d.y, uRot.y * d.x + uRot.x * d.y) * uScale;
}

vec4 toClip(vec2 px) {
  return vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
}
`

/** One quad around a street segment, uRadius px wider than it on every side. */
export const SEGMENT_VERT = /* glsl */ `
in vec4 aEnds;
in vec2 aS;
in vec2 aCorner;
uniform float uRadius;
out vec2 vPx;
flat out vec2 vA;
flat out vec2 vB;
flat out vec2 vS;

vec2 segmentQuad() {
  vec2 a = toScreen(aEnds.xy);
  vec2 b = toScreen(aEnds.zw);
  vec2 ab = b - a;
  float len = length(ab);
  vec2 dir = len > 1e-3 ? ab / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 p = (aCorner.x < 0.0 ? a - dir * uRadius : b + dir * uRadius) + nrm * (aCorner.y * uRadius);
  vA = a;
  vB = b;
  vS = aS;
  vPx = p;
  return p;
}
`

/** The pixel's distance from the segment (px), and how far along the route that point is (m). */
export const SEGMENT_FRAG = /* glsl */ `
in vec2 vPx;
flat in vec2 vA;
flat in vec2 vB;
flat in vec2 vS;

vec2 nearest() {
  vec2 ab = vB - vA;
  float t = clamp(dot(vPx - vA, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  return vec2(length(vPx - (vA + ab * t)), mix(vS.x, vS.y, t));
}
`
