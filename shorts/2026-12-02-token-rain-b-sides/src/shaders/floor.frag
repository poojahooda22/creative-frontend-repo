// The ground: a faint pool of light, a pattern that fades with distance, the slab's cast shadow, and,
// where a card asks for it, darkness inside the logo's openings.
uniform sampler2D uShadow; // red: the logo seen from above, blurred; green: the logo's openings
uniform float uExtent;
uniform vec3 uShadowColor;
uniform float uShadowAlpha;
uniform vec2 uCast; // how far the shadow reaches across the floor, on x and z
uniform vec3 uGlow;
uniform float uGlowAlpha;
uniform vec3 uWell;
uniform float uWellAlpha;
uniform vec3 uLine;
uniform float uLineAlpha;
uniform float uPattern; // 0 none, 1 grid, 2 dots
uniform float uCell;
uniform float uReach;

in vec3 vWorld;

out vec4 fragColor;

void main() {
  vec2 p = vWorld.xz;
  float fade = 1.0 - smoothstep(uReach * 0.35, uReach, length(p));

  float mark = 0.0;
  vec2 cell = p / uCell;
  if (uPattern > 1.5) {
    vec2 f = fract(cell) - 0.5;
    float d = length(f) * uCell;
    float aa = fwidth(d);
    mark = 1.0 - smoothstep(0.022 - aa, 0.022 + aa, d);
  } else if (uPattern > 0.5) {
    vec2 f = abs(fract(cell - 0.5) - 0.5) * uCell;
    vec2 aa = fwidth(p);
    vec2 lines = 1.0 - smoothstep(vec2(0.0), aa * 1.2, f);
    mark = max(lines.x, lines.y);
  }

  // The light comes from behind and to the left, so the slab's outline is swept toward the front right.
  // Taking the darkest of several steps along that sweep gives one solid shadow with a soft edge.
  float shade = 0.0;
  for (int i = 0; i < 8; i++) {
    vec2 from = p - uCast * (float(i) / 7.0);
    shade = max(shade, texture(uShadow, from / (2.0 * uExtent) + 0.5).r);
  }
  shade *= uShadowAlpha;
  float well = texture(uShadow, p / (2.0 * uExtent) + 0.5).g * uWellAlpha;
  // On a dark card the floor is lit a little round the slab, or a shadow would have nothing to darken.
  float glow = uGlowAlpha * (1.0 - smoothstep(0.3, 3.3, length(p)));
  float line = mark * uLineAlpha * fade;

  // Four layers, bottom to top: the light, the pattern, the shadow, the wells.
  vec3 color = uGlow * glow;
  float alpha = glow;
  color = color * (1.0 - line) + uLine * line;
  alpha = alpha * (1.0 - line) + line;
  color = color * (1.0 - shade) + uShadowColor * shade;
  alpha = alpha * (1.0 - shade) + shade;
  color = color * (1.0 - well) + uWell * well;
  alpha = alpha * (1.0 - well) + well;

  if (alpha < 0.002) discard;
  fragColor = vec4(color / alpha, alpha);
}
