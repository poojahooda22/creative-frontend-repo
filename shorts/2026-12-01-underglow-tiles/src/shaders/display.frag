uniform float uTime;
uniform float uFrom;
uniform float uTo;
uniform float uMix;
uniform vec3 uColor;
uniform float uGain;

in vec2 vUv;
out vec4 fragColor;

const float GRID = 9.0;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// 1 where the dot in this cell is lit. Patterns: -1 dark, 0 checking, 1 savings, 2 lending.
float pattern(float id, vec2 cell) {
  vec2 centred = cell - 4.0;
  if (id < -0.5) return 0.0;
  if (id < 0.5) {
    // Checking: a frame with one dot at its centre.
    float ring = max(abs(centred.x), abs(centred.y));
    return max(step(2.5, ring) * step(ring, 3.5), step(ring, 0.5));
  }
  if (id < 1.5) {
    // Savings: columns that grow from one side to the other.
    return step(1.0, cell.x) * step(cell.x, 7.0) * step(1.0, cell.y) * step(cell.y, cell.x);
  }
  // Lending: diagonal bands that travel across the tile.
  return step(mod(centred.x - centred.y - floor(uTime * 2.5), 4.0), 0.5);
}

// The dot-matrix face of the display tile. The material adds this colour to the frame and leaves
// the frame's alpha alone, so the alpha written here is never read.
void main() {
  vec2 grid = vUv * GRID;
  vec2 cell = floor(grid);
  float distanceToCentre = length(fract(grid) - 0.5);
  float soften = fwidth(distanceToCentre);
  float dotShape = 1.0 - smoothstep(0.26 - soften, 0.26 + soften, distanceToCentre);
  // Each dot changes over at its own moment, so a new pattern washes in instead of snapping.
  float seed = hash(cell);
  float turn = clamp(uMix * 1.7 - seed * 0.7, 0.0, 1.0);
  float lit = mix(pattern(uFrom, cell), pattern(uTo, cell), turn);
  float flicker = 0.88 + 0.12 * sin(uTime * 2.3 + seed * 6.2831853);
  float level = mix(0.05, uGain * flicker, lit);
  fragColor = vec4(uColor * (level * dotShape), 1.0);
}
