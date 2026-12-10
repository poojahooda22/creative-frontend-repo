// A square around the pickup, in px, for the dot, its glow, the flash and the rings.
in vec2 aCorner;
uniform vec2 uPickup; // metres
uniform float uSize; // half the square's side, px
out vec2 vOff;

void main() {
  vOff = aCorner * uSize;
  gl_Position = toClip(toScreen(uPickup) + vOff);
}
