#version 300 es
precision highp float;

// The tutor's presence: a soft sphere whose surface moves with the conversation.
// uLevel is how lively it is. uFlow sends rings inward while the tutor listens (-1) and outward while
// it speaks (+1). uSwirl turns the surface while it thinks.
uniform vec2 uResolution;
uniform float uTime;
uniform float uLevel;
uniform float uFlow;
uniform float uSwirl;
uniform vec3 uDeep;
uniform vec3 uBright;
uniform vec3 uRim;

out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amplitude * noise(p);
    p = p * 2.03 + 17.1;
    amplitude *= 0.5;
  }
  return sum;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
  float r = length(uv);
  float angle = atan(uv.y, uv.x);

  // The outline breathes, and breathes more when there is sound.
  // Noise is sampled on a circle so the outline has no seam where the angle wraps.
  vec2 around = vec2(cos(angle), sin(angle));
  float wobble = (fbm(around * 1.4 + uTime * 0.22) - 0.5) * (0.035 + 0.11 * uLevel);
  float radius = 0.6 + wobble + 0.03 * uLevel;
  float edge = 1.5 / min(uResolution.x, uResolution.y) * 2.0;
  float inside = smoothstep(radius + edge, radius - edge, r);

  // A sphere's height at this point, for shading.
  float unit = clamp(r / radius, 0.0, 1.0);
  float height = sqrt(1.0 - unit * unit);

  // The surface: slow cloud, turned while thinking.
  float turn = uSwirl * (1.0 - unit) * 2.4 + uTime * 0.12;
  vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * uv;
  float cloud = fbm(q * 2.3 + vec2(uTime * 0.1, -uTime * 0.07));

  // Rings travelling in or out with the flow of speech.
  float rings = 0.5 + 0.5 * sin(unit * 15.0 - uTime * 4.2 * uFlow);
  float surface = mix(cloud, rings, 0.42 * abs(uFlow) * uLevel);

  vec3 color = mix(uDeep, uBright, smoothstep(0.2, 0.85, surface));
  color = mix(color, uRim, pow(1.0 - height, 2.6) * 0.75);
  // A soft light from the upper left.
  float light = pow(max(0.0, 1.0 - length(uv - vec2(-0.2, 0.24) * radius / 0.6) / (radius * 0.9)), 3.0);
  color += uRim * light * 0.35;

  // A halo outside the edge that grows with the level.
  float halo = smoothstep(radius + 0.34, radius, r) * (1.0 - inside) * (0.05 + 0.3 * uLevel);

  float alpha = clamp(inside + halo, 0.0, 1.0);
  vec3 lit = mix(uBright, color, inside);
  // Premultiplied, so the page shows through around the orb.
  fragColor = vec4(lit * alpha, alpha);
}
