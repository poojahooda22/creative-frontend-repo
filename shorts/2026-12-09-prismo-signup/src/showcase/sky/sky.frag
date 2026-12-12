// The panel's sky in one pass: a blue gradient that sinks to navy at the bottom-right,
// lighter diagonal planes, the reference's seven shooting stars, two fast meteors, and a little
// grain. Everything is placed in artboard pixels (704 x 928, the reference panel) and mapped onto
// the real panel by uArtOffset/uArtScale. Colours are sRGB values written straight out, so they
// match the design file. The reference's two white beams across the panel are left out.
//
// Motion (uTime > 0): the diagonal planes come up from the bottom one after another, and a light
// runs up them in the same order every few seconds; the shooting stars fall down-left and come
// back at fresh spots. At uTime 0 (the still frame) everything else sits where the reference has it.

uniform vec2 uResolution;  // drawing buffer, device px
uniform float uPixelRatio;
uniform vec2 uArtOffset;   // CSS px of the artboard origin inside the panel
uniform float uArtScale;   // CSS px per artboard px
uniform float uTime;       // seconds; 0 for the still frame

out vec4 fragColor;

const vec2 ART = vec2(704.0, 928.0);
const vec2 DOWN_LEFT = vec2(-0.70710678, 0.70710678);

// Vertical colour profiles, sampled from the reference down its left and right edges.
const int STOPS = 9;
const float STOP_V[STOPS] = float[](0.0, 0.26, 0.42, 0.58, 0.66, 0.74, 0.82, 0.91, 1.0);
const vec3 LEFT[STOPS] = vec3[](
  vec3(100.0, 119.0, 193.0), vec3(96.0, 114.0, 186.0), vec3(91.0, 109.0, 180.0),
  vec3(87.0, 104.0, 175.0), vec3(77.0, 93.0, 157.0), vec3(67.0, 80.0, 137.0),
  vec3(56.0, 67.0, 115.0), vec3(45.0, 54.0, 90.0), vec3(31.0, 37.0, 61.0)
);
const vec3 RIGHT[STOPS] = vec3[](
  vec3(98.0, 117.0, 191.0), vec3(96.0, 115.0, 190.0), vec3(86.0, 103.0, 179.0),
  vec3(64.0, 76.0, 126.0), vec3(52.0, 62.0, 102.0), vec3(44.0, 52.0, 87.0),
  vec3(36.0, 42.0, 70.0), vec3(28.0, 33.0, 55.0), vec3(24.0, 24.0, 40.0)
);

vec3 profile(float v, bool right) {
  v = clamp(v, 0.0, 1.0);
  for (int i = 1; i < STOPS; i++) {
    if (v <= STOP_V[i]) {
      float f = (v - STOP_V[i - 1]) / (STOP_V[i] - STOP_V[i - 1]);
      return right ? mix(RIGHT[i - 1], RIGHT[i], f) : mix(LEFT[i - 1], LEFT[i], f);
    }
  }
  return right ? RIGHT[STOPS - 1] : LEFT[STOPS - 1];
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Distance from p to segment ab, and how far along it (0 at a, 1 at b) the closest point is.
float segment(vec2 p, vec2 a, vec2 b, out float t) {
  vec2 ab = b - a;
  t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - (a + ab * t));
}

// A thin streak whose head is brightest and whose tail fades out.
float streak(vec2 p, vec2 head, float len, float width) {
  float t;
  float d = segment(p, head, head - DOWN_LEFT * len, t);
  float fade = pow(1.0 - t, 1.6);
  float core = exp(-(d * d) / (2.0 * width * width));
  float glow = exp(-d / (width * 3.5)) * 0.22;
  return (core + glow) * fade;
}

// The four-point glint at a shooting star's head.
float sparkle(vec2 p, vec2 c, float size) {
  vec2 q = abs(p - c);
  float arms = exp(-q.x / 0.7) * exp(-q.y / size) + exp(-q.y / 0.7) * exp(-q.x / size);
  float dotCore = exp(-dot(q, q) / 1.6);
  return arms * 0.9 + dotCore;
}

// A meteor that crosses the panel every few seconds, starting at a fresh point each time.
float meteor(vec2 p, float time, float period, float seed) {
  float cycle = floor((time + seed * period) / period);
  float phase = fract((time + seed * period) / period);
  float flight = 0.9 / period;  // seconds of flight as a share of the period
  if (time <= 0.0 || phase > flight) return 0.0;
  float k = phase / flight;
  vec2 start = vec2(240.0 + hash12(vec2(cycle, seed * 17.0)) * 520.0, -40.0 + hash12(vec2(seed * 31.0, cycle)) * 260.0);
  vec2 head = start + DOWN_LEFT * (k * 760.0);
  float life = smoothstep(0.0, 0.18, k) * (1.0 - smoothstep(0.62, 1.0, k));
  return streak(p, head, 150.0, 0.8) * life;
}

// ---------------------------------------------------------------- the shooting stars

// The reference's seven shooting stars: head and length in artboard px, core width,
// glint strength and size (0: no glint), brightness.
const int STARS = 7;
const vec2 STAR_HEAD[STARS] = vec2[](
  vec2(296.0, 89.0), vec2(56.0, 910.0), vec2(83.0, 59.0), vec2(178.0, 637.0),
  vec2(9.0, 455.0), vec2(672.0, 125.0), vec2(405.0, 197.0)
);
const float STAR_LEN[STARS] = float[](67.0, 56.0, 44.0, 73.0, 40.0, 36.0, 20.0);
const float STAR_WIDTH[STARS] = float[](0.75, 0.75, 0.75, 0.75, 0.7, 0.65, 0.6);
const float STAR_GLINT[STARS] = float[](0.55, 0.8, 0.8, 0.6, 0.5, 0.0, 0.0);
const float STAR_GLINT_SIZE[STARS] = float[](4.0, 5.0, 5.0, 4.0, 3.5, 1.0, 1.0);
const float STAR_GAIN[STARS] = float[](1.0, 1.0, 1.0, 1.0, 1.0, 0.8, 0.7);

// Star i, falling down-left. Its first fall starts from its reference spot at full brightness;
// after a short pause it comes back at a fresh spot, fades in, falls and fades out, again and again.
// One exit only: an early return inside the caller's loop makes ANGLE's D3D compiler warn.
float fallingStar(vec2 p, int i) {
  vec2 head = STAR_HEAD[i];
  float len = STAR_LEN[i];
  float alpha = 1.0;
  if (uTime > 0.0) {
    float fi = float(i);
    float speed = 60.0 + 1.6 * len;  // px/s: the longer streaks read as nearer, so they fall faster
    float travel = 320.0 + 2.0 * len;
    float flight = travel / speed;
    float period = flight + 1.2 + 1.6 * hash12(vec2(fi * 7.31 + 1.0, 4.7));
    float cycle = floor(uTime / period);
    float k = (uTime - cycle * period) / flight;  // 0 to 1 while it falls, above 1 while it waits
    if (cycle > 0.0) {
      vec2 h = vec2(hash12(vec2(fi * 13.7 + 0.5, cycle)), hash12(vec2(cycle * 1.7 + 0.3, fi * 5.3)));
      head = vec2(mix(140.0, 760.0, h.x), mix(-30.0, 640.0, h.y));
      alpha = smoothstep(0.0, 0.12, k);
    }
    head += DOWN_LEFT * (travel * min(k, 1.0));
    alpha *= 1.0 - smoothstep(0.6, 1.0, k);
  }
  float light = 0.0;
  if (alpha > 0.0 && distance(p, head) < len + 32.0) {
    float glint = STAR_GLINT[i] > 0.0 ? sparkle(p, head, STAR_GLINT_SIZE[i]) * STAR_GLINT[i] : 0.0;
    light = (streak(p, head, len, STAR_WIDTH[i]) + glint) * STAR_GAIN[i] * alpha;
  }
  return light;
}

// ---------------------------------------------------------------- the diagonal lines

// Along the diagonal, r grows toward the upper right: about -656 at the panel's bottom-left
// corner, 498 at its top-right corner. A line "comes up" as a front sweeps r from below to above.
const float R_FROM = -700.0;
const float R_TO = 560.0;
const float RISE_START = 0.15;    // s before the first line starts
const float RISE_SECONDS = 1.5;   // one line coming up
const float LINE_STAGGER = 0.35;  // the next line, this much later
const float PULSE_FIRST = 6.0;    // s: the first light runs up the lines
const float PULSE_PERIOD = 8.0;   // and again this often
const float PULSE_SECONDS = 2.2;

// Line `order` (0 is the lowest) coming up from the bottom: x is how much of it shows at r,
// y a bright front that travels with it and fades as it arrives.
vec2 rise(float r, float order) {
  if (uTime <= 0.0) return vec2(1.0, 0.0);
  float k = clamp((uTime - RISE_START - order * LINE_STAGGER) / RISE_SECONDS, 0.0, 1.0);
  float front = mix(R_FROM, R_TO, 1.0 - pow(1.0 - k, 3.0));
  float shown = 1.0 - smoothstep(front - 90.0, front, r);
  float lead = exp(-pow((r - front) / 45.0, 2.0)) * (1.0 - k);
  return vec2(shown, lead);
}

// A soft light running up line `order`, every PULSE_PERIOD seconds after the lines are in.
float pulse(float r, float order) {
  float t = uTime - PULSE_FIRST - order * LINE_STAGGER;
  if (uTime <= 0.0 || t < 0.0) return 0.0;
  float k = mod(t, PULSE_PERIOD) / PULSE_SECONDS;
  if (k > 1.0) return 0.0;
  float at = mix(R_FROM, R_TO, k);
  return exp(-pow((r - at) / 80.0, 2.0)) * sin(3.14159265 * k);
}

void main() {
  vec2 css = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uPixelRatio;
  vec2 a = (css - uArtOffset) / uArtScale;
  vec2 uv = a / ART;

  // Base: left and right profiles, the right one taking over toward the bottom-right corner.
  float w = smoothstep(0.42, 1.0, uv.x);
  vec3 col = mix(profile(uv.y, false), profile(uv.y, true), w);

  // s runs across the diagonal lines, r along them.
  float s = a.x + a.y;
  float r = (a.x - a.y) * 0.70710678;

  // The planes, from the bottom up: the band (0), then the corner plane (1).
  vec2 riseBand = rise(r, 0.0);
  vec2 riseCorner = rise(r, 1.0);

  // Lighter diagonal planes, banded along x + y like light through blinds.
  float corner = (1.0 - smoothstep(150.0, 235.0, s)) * 24.0;
  float band = smoothstep(425.0, 470.0, s) * (1.0 - smoothstep(735.0, 800.0, s)) * 15.0 * (1.0 - smoothstep(0.35, 0.9, uv.y));
  float planes = corner * (riseCorner.x + 0.5 * riseCorner.y + 0.35 * pulse(r, 1.0))
               + band * (riseBand.x + 0.5 * riseBand.y + 0.35 * pulse(r, 0.0));
  col += vec3(0.86, 1.0, 1.0) * planes;

  vec3 light = vec3(222.0, 232.0, 255.0);

  float stars = 0.0;
  for (int i = 0; i < STARS; i++) stars += fallingStar(a, i);

  float live = meteor(a, uTime, 7.0, 0.31) + meteor(a, uTime, 11.0, 0.77);

  float glow = stars + live;
  col = mix(col, light, clamp(glow, 0.0, 1.0));

  // Fine grain, fixed in place so it never crawls.
  col += (hash12(floor(css * uPixelRatio)) - 0.5) * 5.0;

  fragColor = vec4(col / 255.0, 1.0);
}
