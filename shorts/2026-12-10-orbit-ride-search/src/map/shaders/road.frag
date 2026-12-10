// A road: the segment's distance field, cut at uHalf px with a one-pixel soft edge and round ends,
// so joins between segments close up. Premultiplied alpha.
uniform float uHalf;
uniform vec3 uColor;
uniform float uOpacity;
in vec2 vPx;
flat in vec2 vA;
flat in vec2 vB;
out vec4 fragColor;

void main() {
  vec2 ab = vB - vA;
  float t = clamp(dot(vPx - vA, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
  float d = length(vPx - (vA + ab * t));
  float a = (1.0 - smoothstep(uHalf - 0.5, uHalf + 0.5, d)) * uOpacity;
  if (a <= 0.0) discard;
  fragColor = vec4(uColor * a, a);
}
