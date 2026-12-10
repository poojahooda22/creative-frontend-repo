// The mark: a slab in three flat tones.
uniform vec3 uTop;
uniform vec3 uFront;
uniform vec3 uRight;
uniform float uDepth;

out vec3 vNormal;
out vec3 vTop;
out vec3 vFront;
out vec3 vRight;
out float vAlpha;
out float vRise;
out float vSheen;

void main() {
  vec4 placed = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vTop = uTop;
  vFront = uFront;
  vRight = uRight;
  vAlpha = 1.0;
  vRise = position.y / uDepth;
  // The top face is a touch lighter toward the back, as if lit from behind the slab.
  vSheen = clamp(-(position.z * 0.75 + position.x * 0.25) / 1.4, -1.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * placed;
}
