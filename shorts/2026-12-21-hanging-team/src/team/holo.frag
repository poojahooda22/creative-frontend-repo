#version 300 es
// Pearl holographic foil for the back of a card (the front has no shader, as on the reference).
// Measured on the reference's back face: near-white pearl with pastel bands running corner to corner
// (pink at the top left, then peach, a pale yellow-green, mint, sky blue and lavender towards the right),
// bands that slide as the card turns and as the cursor moves, and a soft white glow under the cursor.
precision highp float;

uniform vec2 uRes;      // face size in device px
uniform vec2 uPointer;  // pointer in face uv (0..1, y down), or a slow drift when it is elsewhere
uniform vec2 uTilt;     // how far the face is turned: hover tilt plus swing, about -1..1
uniform float uTime;    // seconds
uniform float uSeed;    // per card
uniform float uGlare;   // 0..1, how much the pointer is on this face

out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * noise(p);
    p = p * 2.02 + 17.13;
    a *= 0.5;
  }
  return s;
}

// The foil's colours in order along a band, cyclic.
vec3 foil(float t) {
  const vec3 c0 = vec3(1.000, 0.820, 0.910); // pink
  const vec3 c1 = vec3(1.000, 0.905, 0.820); // peach
  const vec3 c2 = vec3(0.930, 0.975, 0.800); // pale yellow-green
  const vec3 c3 = vec3(0.800, 0.965, 0.915); // mint
  const vec3 c4 = vec3(0.790, 0.880, 1.000); // sky
  const vec3 c5 = vec3(0.880, 0.805, 1.000); // lavender
  float x = fract(t) * 6.0;
  float k = floor(x);
  float f = smoothstep(0.0, 1.0, x - k);
  vec3 a = k < 1.0 ? c0 : k < 2.0 ? c1 : k < 3.0 ? c2 : k < 4.0 ? c3 : k < 5.0 ? c4 : c5;
  vec3 b = k < 1.0 ? c1 : k < 2.0 ? c2 : k < 3.0 ? c3 : k < 4.0 ? c4 : k < 5.0 ? c5 : c0;
  return mix(a, b, f);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 ptr = vec2(uPointer.x * aspect, uPointer.y);
  vec2 view = uTilt + (uPointer - 0.5) * 0.45;

  // Slow flowing warp, so the bands bend like foil rather than run as straight stripes.
  vec2 q = p * 1.45 + vec2(uTime * 0.03, -uTime * 0.022) + uSeed;
  vec2 w = vec2(fbm(q), fbm(q + vec2(5.2, 1.3)));
  float n = fbm(p * 1.2 + w * 1.6 + uSeed * 1.7);

  // Bands corner to corner (top left to bottom right), about one cycle across the card as on the reference's
  // back, sliding with the view.
  float band = dot(uv - 0.5, normalize(vec2(1.0, 0.72))) * 0.9 + (n - 0.5) * 0.65 + dot(view, vec2(0.42, 0.3)) + 0.12;
  vec3 film = foil(band);

  float d = length(p - ptr);
  float rim = smoothstep(0.2, 0.75, length((uv - 0.5) * vec2(1.0, 0.8)));

  vec3 pearl = vec3(0.972, 0.968, 0.986);
  vec3 col = mix(pearl, film, mix(0.62, 0.86, rim));
  // Soft white glow under the cursor.
  col = mix(col, vec3(1.0), exp(-d * d * 9.0) * 0.55 * uGlare);
  // Fine glitter: a few 2 px cells that catch the light as the view angle changes, mostly near the cursor.
  vec2 cell = floor(gl_FragCoord.xy / 2.0);
  float h = hash12(cell + uSeed * 13.0);
  float twinkle = 0.5 + 0.5 * sin(uTime * 2.2 + h * 50.0 + dot(view, vec2(11.0, 7.0)));
  float spark = step(0.9935, h) * twinkle * mix(0.25, 1.0, exp(-d * d * 4.0) * uGlare);
  col += spark * 0.35;
  fragColor = vec4(min(col, vec3(1.0)), 1.0);
}
