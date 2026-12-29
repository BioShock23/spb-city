/** бросок с руки: летом мячи и арбузы, зимой снежки */
export function createThrowing({ context, isWinter, spawnBody }) {
  const { player, mode: getMode, citySound: sound } = context;
  const throwing = {
    count: 0,
    cooldown: 0,
  };
  const throwDirection = [0, 0, 0];
  function throwItem() {
    if (
      throwing.cooldown > 0 ||
      !(getMode() == 'walk' || getMode() == 'boat' || getMode() == 'roof' || getMode() == 'top') ||
      (context.waterLevel() > 0.9 && getMode() != 'boat')
    ) {
      return false;
    }
    throwing.cooldown = 0.24;
    const cosPitch = Math.cos(player.pitch);
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    const isWinterNow = isWinter();
    const kind = isWinterNow ? -5 : throwing.count++ % 3 == 2 ? -3 : -2;
    const speed = isWinterNow ? 17 : kind == -3 ? 10.5 : 14;
    throwDirection[0] = sinYaw * cosPitch - cosYaw * 0.022;
    throwDirection[1] = Math.sin(player.pitch) + (isWinterNow ? 0.075 : 0.13);
    throwDirection[2] = -cosYaw * cosPitch - sinYaw * 0.022;
    const body = spawnBody(
      kind,
      player.x + sinYaw * 0.45 + cosYaw * 0.2,
      player.cameraHeight - 0.16,
      -player.y - cosYaw * 0.45 + sinYaw * 0.2,
      throwDirection[0] * speed + (player.velocityX || 0) * 0.8,
      throwDirection[1] * speed,
      throwDirection[2] * speed - (player.velocityY || 0) * 0.8,
      1,
    );
    body.spinX = (Math.random() - 0.5) * 14 + cosYaw * 9;
    body.spinZ = (Math.random() - 0.5) * 14;
    body.spinY = (Math.random() - 0.5) * 6;
    if (sound.hit) {
      sound.hit('throw', 0.5, 0);
    }
    return true;
  }
  return { throwing, throwItem };
}
