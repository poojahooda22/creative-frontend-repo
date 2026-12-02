// The ground: a faint pattern that fades with distance, the slab's soft shadow, and,
// where a card asks for it, darkness inside the logo's openings.
uniform sampler2D uShadow; // red: the shadow, green: the logo's openings
uniform float uExtent;
uniform vec3 uShadowColor;
uniform float uShadowAlpha;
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

  vec2 picture = texture(uShadow, p / (2.0 * uExtent) + 0.5).rg;
  float shade = picture.r * uShadowAlpha;
  float well = picture.g * uWellAlpha;

  // Three layers, bottom to top: the pattern, the shadow, the wells.
  vec3 color = uLine * (mark * uLineAlpha * fade);
  float alpha = mark * uLineAlpha * fade;
  color = color * (1.0 - shade) + uShadowColor * shade;
  alpha = alpha * (1.0 - shade) + shade;
  color = color * (1.0 - well) + uWell * well;
  alpha = alpha * (1.0 - well) + well;

  if (alpha < 0.002) discard;
  fragColor = vec4(color / alpha, alpha);
}
