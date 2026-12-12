in float vAlpha;
out vec4 fragColor;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = 1.0 - smoothstep(0.35, 1.0, d);
  fragColor = vec4(1.0, 1.0, 1.0, a * vAlpha);
}
