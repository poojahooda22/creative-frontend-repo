in vec2 vPoint;
in vec4 vRing;
in vec3 vColor;

out vec4 fragColor;

void main() {
  float d = abs(length(vPoint) - vRing.x);
  float aa = fwidth(d);
  float alpha = vRing.z * (1.0 - smoothstep(vRing.y * 0.5 - aa, vRing.y * 0.5 + aa, d));
  if (alpha < 0.003) discard;
  fragColor = vec4(vColor, alpha);
}
