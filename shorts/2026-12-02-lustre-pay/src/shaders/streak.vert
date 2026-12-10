// A drop: a thin quad from its head to its tail, turned to face the camera.
in vec3 aHead;
in vec3 aTail;
in vec4 aStyle; // width, alpha, unused, unused
in vec3 aColor;

uniform vec3 uView;

out vec2 vUv;
out vec4 vStyle;
out vec3 vColor;

void main() {
  vec3 side = normalize(cross(aTail, uView));
  vec3 world = aHead + aTail * uv.y + side * (uv.x - 0.5) * aStyle.x;
  vUv = uv;
  vStyle = aStyle;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
