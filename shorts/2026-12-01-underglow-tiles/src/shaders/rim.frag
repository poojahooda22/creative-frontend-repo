uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;
uniform float uPhase;

in float vAcross;
in float vAlong;
out vec4 fragColor;

// The strip of light under a tile. The material adds this colour to the frame and leaves the
// frame's alpha alone, so the alpha written here is never read.
void main() {
  // Brightest just inside the tile's outline, fading under the base and at the open edge.
  float profile = smoothstep(0.0, 0.7, vAcross) * (1.0 - smoothstep(0.88, 1.0, vAcross));
  // One slow highlight travels around the tile.
  float lap = fract(vAlong - uTime * 0.06 - uPhase);
  float sweep = smoothstep(0.0, 0.35, lap) * (1.0 - smoothstep(0.35, 1.0, lap));
  float level = 0.7 + 0.3 * sweep;
  fragColor = vec4(uColor * (uIntensity * profile * level), 1.0);
}
