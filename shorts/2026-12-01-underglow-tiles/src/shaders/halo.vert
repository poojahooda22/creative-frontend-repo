out vec2 vLocal;

void main() {
  // The quad lies flat, so its x and z are the tile's own floor coordinates.
  vLocal = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
