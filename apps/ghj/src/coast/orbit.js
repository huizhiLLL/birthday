import { litHoldDuration } from '../story.js';

const startAzimuth = Math.PI / 10;
const turn = -Math.PI * .29;

export function createCameraOrbit() {
  let angle = startAzimuth;
  let velocity = 0;
  let release;

  return function orbit(progress, dt, litOrbit) {
    if (litOrbit === null) {
      const next = startAzimuth + turn * progress ** 2 * (2 - progress);
      velocity = dt > 0 ? (next - angle) / dt : 0;
      // Returning to the lighting shot also clears any previous coast.
      if (release || progress === 0) velocity = 0;
      release = undefined;
      angle = next;
    } else {
      if (!release || litOrbit < release.progress) {
        const beforeRelease = Math.max(0, dt - litOrbit * litHoldDuration);
        const start = angle === startAzimuth && velocity === 0 ? startAzimuth + turn : angle;
        release = { angle: start + velocity * beforeRelease, velocity, progress: litOrbit };
      }
      release.progress = litOrbit;
      // Integrate a cosine deceleration. Its initial speed matches the live orbit.
      const travel = (litOrbit + Math.sin(Math.PI * litOrbit) / Math.PI) * litHoldDuration / 2;
      angle = release.angle + release.velocity * travel;
    }
    return angle;
  };
}
