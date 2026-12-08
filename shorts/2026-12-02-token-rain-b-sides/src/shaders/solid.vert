// Flat-toned solids: the logo slabs and the instanced boxes.
#ifdef BOXES
in vec3 aOffset;
in vec3 aScale;
in vec3 aTop;
in float aAlpha;
#else
uniform vec3 uTop;
uniform vec3 uFront;
uniform vec3 uRight;
uniform float uDepth;
#endif

out vec3 vNormal;
out vec3 vTop;
out vec3 vFront;
out vec3 vRight;
out float vAlpha;
out float vRise;
out float vSheen;

void main() {
#ifdef BOXES
  vec3 world = aOffset + position * aScale;
  vNormal = normal;
  vTop = aTop;
  vFront = aTop * 0.74;
  vRight = aTop * 0.54;
  vAlpha = aAlpha;
  vRise = position.y;
  vSheen = 0.0;
#else
  vec4 placed = modelMatrix * vec4(position, 1.0);
  vec3 world = placed.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vTop = uTop;
  vFront = uFront;
  vRight = uRight;
  vAlpha = 1.0;
  vRise = position.y / uDepth;
  // The top face is a touch lighter toward the back, as if lit from behind the slab.
  vSheen = clamp(-(position.z * 0.75 + position.x * 0.25) / 1.4, -1.0, 1.0);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
