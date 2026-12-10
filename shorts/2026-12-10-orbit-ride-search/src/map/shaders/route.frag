// The matched driver's route: lit from the car toward the pickup as a light runs along it,
// then held as a steady line. The stretch the car has already driven goes dark.
uniform float uDraw; // metres lit, from the car's end
uniform float uFrom; // metres the car has driven
uniform float uLead; // 0 to 1: the running light's bright head
out vec4 fragColor;

void main() {
  vec2 n = nearest();
  if (n.y > uDraw || n.y < uFrom) discard;
  float d2 = n.x * n.x;
  float lead = exp(-(uDraw - n.y) / 28.0) * uLead;
  vec3 core = vec3(0.86, 0.94, 1.0) * exp(-d2 / 1.6) * (0.5 + 0.6 * lead);
  vec3 glow = vec3(0.12, 0.44, 1.0) * exp(-d2 / 30.0) * (0.42 + 0.35 * lead);
  fragColor = vec4(core + glow, 1.0);
}
