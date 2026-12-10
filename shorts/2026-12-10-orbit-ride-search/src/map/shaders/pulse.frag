// The pickup dot, after the reference: a blue disc in a thin white ring that tints the streets
// around it blue, burns white when the trails arrive, and sends out two translucent discs with
// light rims. Output is premultiplied alpha.
uniform float uLayer; // 0: the tint, drawn under the trails; 1: rings, flash and dot, over them
uniform float uTint;
uniform float uFlash;
uniform float uInner;
uniform float uOuter;
uniform float uRing;
uniform float uDot;
in vec2 vOff;
out vec4 fragColor;

const float DOT_R = 11.5;
const float FILL_R = 9.6;
const vec3 BLUE = vec3(37.0, 131.0, 250.0) / 255.0;
const vec3 RING_WHITE = vec3(210.0, 245.0, 255.0) / 255.0;

vec4 over(vec4 top, vec4 under) {
  return top + under * (1.0 - top.a);
}

vec4 disc(float r, float radius) {
  float fill = (1.0 - smoothstep(radius - 0.8, radius + 0.8, r)) * 0.14;
  float rim = exp(-pow((r - radius) / 0.75, 2.0)) * 0.4;
  return vec4(vec3(45.0, 125.0, 250.0) / 255.0 * fill + vec3(175.0, 208.0, 255.0) / 255.0 * rim, fill + rim);
}

void main() {
  float r = length(vOff);
  if (uLayer < 0.5) {
    // Measured on the reference: about a third at 25 px from the centre, gone by 50 px.
    float a = uTint * 0.55 * exp(-pow((r - 9.0) / 22.0, 2.0));
    fragColor = vec4(vec3(10.0, 70.0, 160.0) / 255.0 * a, a);
    return;
  }
  vec4 c = vec4(0.0);
  if (uRing > 0.0) {
    c = over(disc(r, uOuter) * uRing, c);
    c = over(disc(r, uInner) * uRing, c);
  }
  c.rgb += uFlash * (vec3(0.6, 0.8, 1.0) * exp(-pow(r / 16.0, 2.0)) * 0.95 + vec3(0.15, 0.45, 1.0) * exp(-pow(r / 34.0, 2.0)) * 0.55);
  float outer = 1.0 - smoothstep(DOT_R - 0.7, DOT_R + 0.7, r);
  float inner = 1.0 - smoothstep(FILL_R - 0.7, FILL_R + 0.7, r);
  vec3 col = mix(RING_WHITE, mix(BLUE, vec3(1.0), uFlash), inner);
  c = over(vec4(col, 1.0) * outer * uDot, c);
  fragColor = c;
}
