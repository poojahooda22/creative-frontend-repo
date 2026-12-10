// A white-blue core with a blue glow, brightest at the head and fading along the tail.
// Drawn with MAX blending, so overlapping segments and trails never add up into hot spots.
uniform float uTail; // metres of tail behind the head
uniform float uScale; // px per metre
in float vHead;
in float vLife;
out vec4 fragColor;

void main() {
  vec2 n = nearest();
  float behind = vHead - n.y;
  if (behind > uTail) discard;
  // Ahead of the head the light rounds off into a bright tip, as on the reference.
  float ahead = max(0.0, -behind) * uScale;
  if (ahead > 9.0) discard;
  behind = max(0.0, behind);
  float along = pow(1.0 - behind / uTail, 1.3) * vLife;
  float head = exp(-behind / (uTail * 0.12));
  float d2 = n.x * n.x + ahead * ahead;
  vec3 core = vec3(0.86, 0.94, 1.0) * exp(-d2 / 1.4) * (0.65 + 0.55 * head);
  vec3 glow = vec3(0.12, 0.44, 1.0) * exp(-d2 / 30.0) * 0.6;
  fragColor = vec4((core + glow) * along, 1.0);
}
