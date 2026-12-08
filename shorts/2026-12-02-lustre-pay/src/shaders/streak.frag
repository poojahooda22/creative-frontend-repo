in vec2 vUv;
in vec4 vStyle;
in vec3 vColor;

out vec4 fragColor;

void main() {
  // A drop: bright at the head, fading up the tail, soft at the sides.
  float across = 1.0 - smoothstep(0.5, 1.0, abs(vUv.x - 0.5) * 2.0);
  float along = pow(1.0 - vUv.y, 1.5);
  float alpha = vStyle.y * across * along;
  if (alpha < 0.003) discard;
  fragColor = vec4(vColor, alpha);
}
