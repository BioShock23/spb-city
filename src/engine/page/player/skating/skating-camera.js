import { lerp } from '../../../shared/math/scalar.js';

/** камера позади игрока: не заходит на берег и опускается под мостами */
export function createSkatingCamera({ host, skating }) {
  const { pl: player } = host;
  let cameraDistance = 4;
  let cameraDrop = 0;
  const placeCamera = (cameraPosition, delta) => {
    const cosPitch = Math.cos(player.pitch);
    const dirX = Math.sin(player.yaw) * cosPitch;
    const dirY = Math.cos(player.yaw) * cosPitch;
    const sinPitch = Math.sin(player.pitch);
    const wantedDistance = skating.kind ? (innerWidth < innerHeight ? 6.6 : 5.6) : innerWidth < innerHeight ? 5.4 : 4.4 + skating.v * 0.07;
    const eyeY = player.y3 + 0.1;
    let clearDistance = 0.8;
    for (; clearDistance < wantedDistance;) {
      const next = clearDistance + 0.4;
      if (!host.water(player.x - dirX * (next + 0.35), player.y - dirY * (next + 0.35))) {
        break;
      }
      clearDistance = next;
    }
    cameraDistance = lerp(
      cameraDistance,
      clearDistance,
      clearDistance < cameraDistance ? Math.min(1, delta * 14) : Math.min(1, delta * 2.5),
    );
    const cameraY = eyeY - sinPitch * cameraDistance + Math.max(0, 1 - cameraDistance / 3) * 1.1;
    const lowY = host.wl() + 1.1;
    let loweredY = cameraY;
    for (let i = 1; i < 10; i++) {
      const t = i / 8;
      const ceiling = host.vault(player.x - dirX * cameraDistance * t, player.y - dirY * cameraDistance * t) - 0.4;
      if (ceiling < 20) {
        loweredY = Math.min(loweredY, lowY + (ceiling - lowY) / Math.min(1, t));
      }
    }
    loweredY = Math.max(loweredY, host.wl() + 0.4);
    cameraDrop = lerp(cameraDrop, Math.max(0, cameraY - loweredY), Math.min(1, delta * (cameraY - loweredY > cameraDrop ? 14 : 2.5)));
    cameraPosition.set(
      player.x - dirX * cameraDistance,
      Math.max(host.wl() + 0.4, cameraY - cameraDrop),
      -(player.y - dirY * cameraDistance),
    );
  };
  const resetDistance = () => {
    cameraDistance = 4;
  };
  return { placeCamera, resetDistance };
}
