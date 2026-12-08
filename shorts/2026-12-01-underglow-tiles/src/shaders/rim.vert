in float aAcross;
in float aAlong;

out float vAcross;
out float vAlong;

void main() {
  vAcross = aAcross;
  vAlong = aAlong;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
