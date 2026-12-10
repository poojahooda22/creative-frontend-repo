// A searching light: each trail belongs to one cycle's set, sets off at its start time and
// reaches the pickup at the same moment as the others, wherever it came from.
in vec4 aTrail; // set, start (s into the cycle), travel time (s), length (m)
uniform float uTime; // s into the current cycle
uniform float uSet;
out float vHead; // metres along the route that the head has reached
out float vLife;

void main() {
  vec2 p = segmentQuad();
  float k = (uTime - aTrail.y) / aTrail.z;
  bool on = abs(aTrail.x - uSet) < 0.5 && k >= 0.0;
  // The reference's heads speed up by about a third on the way in; past the pickup the head
  // keeps that speed, so the tail drains into the dot.
  float run = k <= 1.0 ? 0.84 * k + 0.16 * k * k : 1.0 + 1.16 * (k - 1.0);
  vHead = run * aTrail.w;
  vLife = clamp(k * aTrail.z / 0.08, 0.0, 1.0);
  gl_Position = on ? toClip(p) : vec4(2.0, 2.0, 2.0, 1.0);
}
