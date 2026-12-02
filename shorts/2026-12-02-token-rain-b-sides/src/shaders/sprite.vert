// Small marks that always face the camera: beads, pings, badges.
in vec3 aCenter;
in vec4 aShape; // size, alpha, kind, unused
in vec3 aColor;

uniform vec3 uRight;
uniform vec3 uUp;

out vec2 vPoint;
out vec4 vShape;
out vec3 vColor;

void main() {
  vPoint = position.xy;
  vec3 world = aCenter + (uRight * position.x + uUp * position.y) * aShape.x;
  vShape = aShape;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
