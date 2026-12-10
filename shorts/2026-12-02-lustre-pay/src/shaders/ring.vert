// Ripples: rings that lie flat on a surface.
in vec3 aCenter;
in vec4 aRing; // radius, line width, alpha, unused
in vec3 aColor;

out vec2 vPoint;
out vec4 vRing;
out vec3 vColor;

void main() {
  float reach = aRing.x + aRing.y;
  vPoint = position.xy * 2.0 * reach;
  vec3 world = aCenter + vec3(vPoint.x, 0.0, vPoint.y);
  vRing = aRing;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
