in vec2 vPoint;
in vec4 vShape;
in vec3 vColor;

out vec4 fragColor;

void main() {
  float kind = vShape.z;
  float shape;
  if (kind < 0.5) {
    float d = length(vPoint);
    float aa = fwidth(d);
    shape = 1.0 - smoothstep(0.5 - aa, 0.5, d);
  } else {
    // Rounded square.
    vec2 q = abs(vPoint) - 0.5 + 0.14;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.14;
    float aa = fwidth(d);
    shape = 1.0 - smoothstep(-aa, 0.0, d);
  }
  float alpha = vShape.y * shape;
  if (alpha < 0.003) discard;
  fragColor = vec4(vColor, alpha);
}
