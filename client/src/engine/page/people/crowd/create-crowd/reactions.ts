import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { clamp, lerp } from '../../../../shared/math/scalar.ts';
import { pedestrianTypeByName } from '../kit.ts';
import { propWalks } from './stance.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';
import type { CrowdPerson, Walker } from '../../walkers/kit.ts';
import type { Appearance } from './appearance.ts';

export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

const geoToLocal = (lon: number, lat: number, radius: number) => [(lon - 30.3158) * 55762, (lat - 59.93905) * 111420, radius];

/** что в городе фотографируют: x, y и радиус */
const photoSights = [
  [0, 0, 95],
  geoToLocal(30.3022, 59.9364, 80),
  geoToLocal(30.3084, 59.9326, 80),
  geoToLocal(30.3246, 59.9342, 90),
  geoToLocal(30.3287, 59.9401, 90),
  geoToLocal(30.337, 59.9331, 70),
  geoToLocal(30.3061, 59.9341, 110),
  geoToLocal(30.3128, 59.9405, 80),
  geoToLocal(30.3435, 59.9333, 45),
  geoToLocal(30.3258, 59.9357, 40),
  geoToLocal(30.3316, 59.9377, 50),
  geoToLocal(30.3165, 59.9502, 120),
];

/** отшатнувшегося сносит в сторону с затуханием */
const slideAside = (person: CrowdPerson, dt: number) => {
  if (person.shoveX) {
    const decay = Math.exp(-dt * 5);
    person.shoveStepX = person.shoveX * dt;
    person.shoveStepY = person.shoveY! * dt;
    person.shoveX *= decay;
    person.shoveY! *= decay;
    if (Math.abs(person.shoveX) + Math.abs(person.shoveY!) < 0.1) {
      person.shoveX = person.shoveY = person.shoveStepX = person.shoveStepY = 0;
    }
  }
};

/** чьими глазами видна толпа: игрок на улице или в метро */
export interface CrowdViewer {
  x: number;
  y: number;
  yaw: number;
  eyeHeight: number;
}

/** прохожий уступает дорогу игроку */
export type Dodge = (walker: Walker, isWalking: number, dt: number) => void;

interface ReactionTools {
  player: CrowdViewer;
  getTime: () => number;
  random: () => number;
}

/** как прохожий замечает игрока и город: пугается бегущего, смотрит, фотографирует */
export function createReactions({ player, getTime, random }: ReactionTools) {
  let lastPlayerPosition: Vec2 | null = null;
  let playerSpeed = 0;
  let playerDirX = 0;
  let playerDirY = 0;
  function trackPlayer(dt: number, isCounted: Flag) {
    if (lastPlayerPosition && dt > 0.0001) {
      const vx = (player.x - lastPlayerPosition[0]) / dt;
      const vy = (player.y - lastPlayerPosition[1]) / dt;
      const speed = vectorLength(vx, vy);
      if (speed < 30) {
        playerSpeed = lerp(playerSpeed, isCounted ? speed : 0, Math.min(1, dt * 8));
        playerDirX = vx / (speed || 1);
        playerDirY = vy / (speed || 1);
      }
    }
    lastPlayerPosition = [player.x, player.y];
  }
  const takeFright = (person: CrowdPerson, dx: number, dy: number, distance: number, now: number) => {
    const approach = -(dx * playerDirX + dy * playerDirY) / distance;
    if (
      window.__spb?.mode != 'car' &&
      playerSpeed > 3.4 &&
      distance < 3.4 &&
      approach > 0.55 &&
      (!person.act || person.act.clip != 'fear') &&
      !(person.nextScareAt! > now)
    ) {
      person.act = {
        clip: 'fear',
        endsAt: now + 0.75,
      };
      person.nextScareAt = now + 4;
      person.lookAtPlayerUntil = now + 3.6;
      const side = dx * playerDirY - dy * playerDirX > 0 ? -1 : 1;
      person.shoveX = -playerDirY * -side * 2.6;
      person.shoveY = playerDirX * -side * 2.6;
    }
  };
  const turnHead = (person: CrowdPerson, dx: number, dy: number, distance: number, now: number, dt: number) => {
    const bearing = wrapAngle(Math.atan2(dx, dy) - (person.yaw || 0));
    if ((person.glanceTimer = (person.glanceTimer ?? random() * 3) - dt) < 0) {
      person.glanceTimer = 1.2 + random() * 3.5;
      person.glanceYaw = random() < 0.45 ? (random() - 0.5) * 1.3 : 0;
      person.looksAtPlayer = distance < 9 && Math.abs(bearing) < 1.9 && random() < 0.5 ? 1 : 0;
    }
    let headYaw = person.glanceYaw || 0;
    let headPitch = 0;
    const actName = person.act && person.act.clip;
    const isLookingAtDevice =
      actName == 'photo' || actName == 'sPhone' || actName == 'sText' || (person.walkClip == 'phone' && person.walkAmount! > 0.5);
    if (now < (person.lookAtPlayerUntil || 0) || (person.looksAtPlayer && distance < 10 && !isLookingAtDevice)) {
      headYaw = bearing;
      headPitch = clamp(Math.atan2(1.62 * 0 + (player.eyeHeight - 1.62 - (person.z || 0)), distance), -0.4, 0.4);
    } else if (isLookingAtDevice) {
      headYaw *= 0.15;
    } else if ((person.leader && person.looksAtPlayer !== 1 && person.glanceYaw! > 0.1) || (person.mate && person.glanceYaw! < -0.1)) {
      const companion = (person.leader || person.mate) as Walker;
      headYaw = wrapAngle(Math.atan2(companion.x - person.x, companion.y - person.y) - (person.yaw || 0));
    }
    const ease = Math.min(1, dt * 6);
    person.headYaw = lerp(person.headYaw || 0, -clamp(headYaw, -1.25, 1.25), ease);
    person.headPitch = lerp(person.headPitch || 0, -headPitch, ease);
  };
  const chooseAct = (person: CrowdPerson, look: Appearance | undefined, now: number, dt: number) => {
    if (
      !(person.leader || person.sit || person.isStationary || !look) &&
      (person.at = (person.at ?? 2 + random() * 9) - dt) < 0 &&
      !person.act
    ) {
      person.at = 5 + random() * 9;
      if (person.isOnRoad || person.isRoadAhead || person.waitTime! > 0 || !person.walkSpeed) {
        return;
      }
      const isTourist = look.typeIndex == pedestrianTypeByName.tourist;
      const sight = photoSights.find((spot) => vectorLength(spot[0] - person.x, spot[1] - person.y) < spot[2]);
      if (sight && !propWalks[look.walkClip] && random() < (isTourist ? 0.75 : 0.16)) {
        person.act = {
          clip: random() < 0.7 ? 'photo' : 'up',
          endsAt: now + 4 + random() * 5,
          yaw: Math.atan2(sight[0] - person.x, sight[1] - person.y),
        };
        if (person.mate) {
          person.mate.act = {
            clip: random() < 0.5 ? 'point' : 'up',
            endsAt: person.act.endsAt,
            yaw: person.act.yaw,
          };
        }
      } else if (!look.busy && random() < 0.05) {
        person.act = {
          clip: 'sPhone',
          endsAt: now + 5 + random() * 7,
        };
      }
    }
  };
  function updatePerson(person: CrowdPerson, dt: number) {
    const now = getTime();
    const dx = player.x - person.x;
    const dy = player.y - person.y;
    const distance = vectorLength(dx, dy) || 1;
    const look = person.appearance;
    if (person.act && now > person.act.endsAt) {
      person.act = null;
      person.at = 4 + random() * 8;
    }
    if (distance > 60) {
      return;
    }
    if (look && !person.isSpeedScaled) {
      person.isSpeedScaled = 1;
      person.walkSpeed! *= look.speedFactor;
    }
    takeFright(person, dx, dy, distance, now);
    slideAside(person, dt);
    turnHead(person, dx, dy, distance, now, dt);
    chooseAct(person, look, now, dt);
  }
  return { trackPlayer, updatePerson };
}
