uniform vec2 uPolygon[4];
uniform int uCount;
uniform float uRadius;
uniform float uReach;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uSpread;

in vec2 vLocal;
out vec4 fragColor;

// Signed distance to the footprint polygon: negative inside, positive outside.
float polygonDistance(vec2 p) {
  float nearest = dot(p - uPolygon[0], p - uPolygon[0]);
  float side = 1.0;
  int j = uCount - 1;
  for (int i = 0; i < uCount; i++) {
    vec2 edge = uPolygon[j] - uPolygon[i];
    vec2 toPoint = p - uPolygon[i];
    vec2 offset = toPoint - edge * clamp(dot(toPoint, edge) / dot(edge, edge), 0.0, 1.0);
    nearest = min(nearest, dot(offset, offset));
    bvec3 crossing = bvec3(
      p.y >= uPolygon[i].y,
      p.y < uPolygon[j].y,
      edge.x * toPoint.y > edge.y * toPoint.x
    );
    if (all(crossing) || all(not(crossing))) side = -side;
    j = i;
  }
  return side * sqrt(nearest);
}

// Light that the strip under a tile throws on the floor. The material adds this colour to the
// frame and leaves the frame's alpha alone, so the alpha written here is never read.
void main() {
  // The strip sits a little inside the rounded outline, so the light starts there.
  float outside = max(polygonDistance(vLocal) - uRadius + 0.03, 0.0);
  float near = exp(-outside / uSpread);
  float far = 1.0 / (1.0 + pow(outside / (uSpread * 3.0), 2.0));
  // Fade to nothing before the edge of the quad.
  float edge = 1.0 - smoothstep(0.7, 1.0, max(abs(vLocal.x), abs(vLocal.y)) / uReach);
  float glow = (0.75 * near + 0.25 * far) * edge;
  fragColor = vec4(uColor * (uIntensity * glow), 1.0);
}
