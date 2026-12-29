import { looseGroups } from '../kit.js';

/** ответные снежки: прохожий поворачивается к игроку, бросает, попадание залепляет экран */
export function createSnowFight({ context, groupPools, retaliations, releaseUnit, spawnBody }) {
  const { player, citySound: sound, mode: getMode, toast } = context;
  let snowOverlay = null;
  const turnToPlayer = (person, dt) => {
    if (person.yaw !== null) {
      person.yaw +=
        Math.atan2(
          Math.sin(Math.atan2(player.x - person.x, player.y - person.y) - person.yaw),
          Math.cos(Math.atan2(player.x - person.x, player.y - person.y) - person.yaw),
        ) * Math.min(1, dt * 7);
    }
  };
  const throwBack = (person) => {
    const handY = (person.z || 0) + 1.5;
    const dx = player.x - person.x;
    const dy = player.y - person.y;
    const dz = player.eyeHeight - 0.12 - handY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 26 || distance < 1 || getMode() != 'walk') {
      return;
    }
    const flightTime = distance / 14;
    const snowball = spawnBody(
      -5,
      person.x + (dx / distance) * 0.5,
      handY,
      -person.y - (dy / distance) * 0.5,
      (dx / flightTime) * 0.97,
      dz / flightTime + 4.9 * flightTime,
      (-dy / flightTime) * 0.97,
      4,
    );
    snowball.isRetaliation = 1;
    if (sound.hit) {
      sound.hit('throw', 0.4, context.pan(person.x, person.y));
    }
  };
  const showSnowOnScreen = () => {
    if (!snowOverlay) {
      snowOverlay = document.createElement('div');
      snowOverlay.style.cssText =
        'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;background:radial-gradient(circle at 46% 44%,#f3f6fc 0 9%,#e6ecf6e6 13%,#e6ecf600 21%),radial-gradient(circle at 60% 36%,#f3f6fc 0 4%,#eef2f900 8%),radial-gradient(circle at 34% 62%,#f3f6fc 0 5%,#eef2f900 9%),radial-gradient(circle at 57% 66%,#f3f6fc 0 3%,#eef2f900 6%),radial-gradient(circle at 28% 30%,#f3f6fc 0 2.5%,#eef2f900 5%)';
      document.body.append(snowOverlay);
    }
    snowOverlay.animate(
      [
        {
          opacity: 0.95,
          transform: 'none',
        },
        {
          opacity: 0.9,
          offset: 0.35,
        },
        {
          opacity: 0,
          transform: 'translateY(9%)',
        },
      ],
      {
        duration: 1900,
        easing: 'ease-in',
      },
    );
  };
  const updateSnowFight = (dt) => {
    for (let i = retaliations.length - 1; i >= 0; i--) {
      const thrower = retaliations[i];
      const person = thrower.a;
      if ((thrower.throwDelay -= dt) > 0) {
        turnToPlayer(person, dt);
        continue;
      }
      retaliations.splice(i, 1);
      throwBack(person);
    }
    for (const unit of groupPools[looseGroups.findIndex((groupDef) => groupDef.kind == -5)]) {
      const body = unit.b[0];
      if (!unit.on || body.throwState != 4) {
        continue;
      }
      const dx = body.x - player.x;
      const dz = body.z + player.y;
      const dy = body.y - player.eyeHeight + 0.35;
      if (dx * dx + dz * dz + dy * dy * 0.35 < 0.32) {
        releaseUnit(unit);
        if (sound.hit) {
          sound.hit('snow', 1, 0);
        }
        player.shake = 0.22;
        player.pitch += 0.05;
        showSnowOnScreen();
        toast('Прилетело в ответ');
      }
    }
  };
  return updateSnowFight;
}
