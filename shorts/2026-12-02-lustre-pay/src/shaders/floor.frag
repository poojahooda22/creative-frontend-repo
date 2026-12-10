// The ground: faint dots that fade with distance, and the mark's soft shadow.
uniform sampler2D uShadow;
uniform float uExtent;
uniform vec3 uShadowColor;
uniform float uShadowAlpha;
uniform vec3 uLine;
uniform float uLineAlpha;
uniform float uCell;
uniform float uReach;

in vec3 vWorld;

out vec4 fragColor;

void main() {
  vec2 p = vWorld.xz;
  float fade = 1.0 - smoothstep(uReach * 0.35, uReach, length(p));

  vec2 f = fract(p / uCell) - 0.5;
  float d = length(f) * uCell;
  float aa = fwidth(d);
  float dots = (1.0 - smoothstep(0.022 - aa, 0.022 + aa, d)) * uLineAlpha * fade;

  float shade = texture(uShadow, p / (2.0 * uExtent) + 0.5).r * uShadowAlpha;

  vec3 color = uLine * dots * (1.0 - shade) + uShadowColor * shade;
  float alpha = dots * (1.0 - shade) + shade;
  if (alpha < 0.002) discard;
  fragColor = vec4(color / alpha, alpha);
}
