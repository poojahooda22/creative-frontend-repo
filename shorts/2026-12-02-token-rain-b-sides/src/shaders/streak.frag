in vec2 vUv;
in vec4 vStyle;
in vec3 vColor;

out vec4 fragColor;

void main() {
  float kind = vStyle.z;
  float across = 1.0 - smoothstep(0.5, 1.0, abs(vUv.x - 0.5) * 2.0);
  float along = 1.0;
  if (kind < 0.5) {
    // Comet: bright at the head, fading up the tail.
    along = pow(1.0 - vUv.y, 1.5);
  } else if (kind < 1.5) {
    // Bar: an even dash with soft ends.
    along = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.94, 1.0, vUv.y));
    across = 1.0 - smoothstep(0.82, 1.0, abs(vUv.x - 0.5) * 2.0);
  } else {
    // Dart: a wedge that narrows to a point at the head.
    float halfWidth = mix(0.04, 1.0, smoothstep(0.0, 0.5, vUv.y));
    across = 1.0 - smoothstep(halfWidth * 0.8, halfWidth, abs(vUv.x - 0.5) * 2.0);
    along = 1.0 - smoothstep(0.55, 1.0, vUv.y);
  }
  float alpha = vStyle.y * across * along;
  if (alpha < 0.003) discard;
  fragColor = vec4(vColor, alpha);
}
