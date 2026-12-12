// Stars at their measured artboard positions. Each one twinkles on its own phase, dimming to
// about a third and swelling a little every 2 to 5 seconds; on the still frame (uTime 0) they
// hold their reference brightness and size.
in float aSize;
in float aBright;
in float aPhase;

uniform vec2 uViewport;   // panel size, CSS px
uniform vec2 uArtOffset;
uniform float uArtScale;
uniform float uPixelRatio;
uniform float uTime;

out float vAlpha;

void main() {
  vec2 css = uArtOffset + position.xy * uArtScale;
  gl_Position = vec4(css.x / uViewport.x * 2.0 - 1.0, 1.0 - css.y / uViewport.y * 2.0, 0.0, 1.0);
  float wave = uTime > 0.0 ? 0.5 + 0.5 * sin(uTime * (1.3 + aPhase * 1.6) + aPhase * 6.2831853) : 1.0;
  vAlpha = aBright * mix(0.35, 1.0, smoothstep(0.0, 1.0, wave));
  gl_PointSize = aSize * uArtScale * uPixelRatio * (0.85 + 0.15 * wave);
}
