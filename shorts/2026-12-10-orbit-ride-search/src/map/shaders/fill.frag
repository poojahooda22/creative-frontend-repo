// A flat map layer. Colours are sRGB values written straight out.
uniform vec3 uColor;
out vec4 fragColor;

void main() {
  fragColor = vec4(uColor, 1.0);
}
