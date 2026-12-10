in vec2 vPoint;
in vec4 vRing;
in vec3 vColor;

out vec4 fragColor;

void main() {
  float radius = vRing.x;
  float width = vRing.y;
  float kind = vRing.w;
  float shape;
  if (kind < 0.5) {
    // Ring.
    float d = abs(length(vPoint) - radius);
    float aa = fwidth(d);
    shape = 1.0 - smoothstep(width * 0.5 - aa, width * 0.5 + aa, d);
  } else {
    // Cross: two strokes on the diagonals.
    vec2 p = abs(vec2(vPoint.x + vPoint.y, vPoint.x - vPoint.y)) * 0.7071;
    float d = min(max(p.x - radius, p.y - width * 0.5), max(p.y - radius, p.x - width * 0.5));
    float aa = fwidth(d);
    shape = 1.0 - smoothstep(-aa, aa, d);
  }
  float alpha = vRing.z * shape;
  if (alpha < 0.003) discard;
  fragColor = vec4(vColor, alpha);
}
