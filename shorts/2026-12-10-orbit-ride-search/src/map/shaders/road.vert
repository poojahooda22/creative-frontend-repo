// One street segment per instance: a quad around it, uHalf px wide on each side plus a pixel for
// the soft edge, so roads keep one width on screen at every zoom.
in vec2 aCorner; // -1/1 along the segment, -1/1 across it
in vec4 aEnds; // instance: segment start and end, metres
uniform float uHalf;
out vec2 vPx;
flat out vec2 vA;
flat out vec2 vB;

void main() {
  vec2 a = toScreen(aEnds.xy);
  vec2 b = toScreen(aEnds.zw);
  vec2 ab = b - a;
  float len = length(ab);
  vec2 dir = len > 1e-3 ? ab / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float r = uHalf + 1.0;
  vec2 p = (aCorner.x < 0.0 ? a - dir * r : b + dir * r) + nrm * (aCorner.y * r);
  vA = a;
  vB = b;
  vPx = p;
  gl_Position = toClip(p);
}
