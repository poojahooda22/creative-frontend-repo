// Three tones picked by where a face points: top, toward the viewer, toward the right.
uniform vec3 uTint;
uniform float uTintAmount;
uniform float uOpacity;

in vec3 vNormal;
in vec3 vTop;
in vec3 vFront;
in vec3 vRight;
in float vAlpha;
in float vRise;
in float vSheen;

out vec4 fragColor;

void main() {
  vec3 n = normalize(vNormal);
  float towardRight = smoothstep(-0.15, 0.85, n.x);
  vec3 wall = mix(vFront, vRight, towardRight);
  // Walls darken a little toward the floor, which seats the slab without a light.
  wall *= mix(0.84, 1.0, smoothstep(0.0, 1.0, vRise));
  vec3 top = vTop * (1.0 + 0.06 * vSheen);
  vec3 color = mix(wall, top, step(0.5, n.y));
  color = mix(color, uTint, uTintAmount);
  fragColor = vec4(color, vAlpha * uOpacity);
}
