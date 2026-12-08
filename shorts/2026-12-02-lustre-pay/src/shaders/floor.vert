out vec3 vWorld;

void main() {
  vec4 placed = modelMatrix * vec4(position, 1.0);
  vWorld = placed.xyz;
  gl_Position = projectionMatrix * viewMatrix * placed;
}
