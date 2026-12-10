// The trip's route: a solid line of one width on screen with round joins. Premultiplied alpha.
uniform float uHalf;
uniform vec3 uColor;
uniform float uOpacity;
out vec4 fragColor;

void main() {
  vec2 n = nearest();
  float a = (1.0 - smoothstep(uHalf - 0.5, uHalf + 0.5, n.x)) * uOpacity;
  if (a <= 0.0) discard;
  fragColor = vec4(uColor * a, a);
}
