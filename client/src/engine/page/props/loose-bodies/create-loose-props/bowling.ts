import { groupIndexByKind } from '../kit.ts';
import { restHeights } from './placement.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';
import type { PoseBody } from './body-pose.ts';
import type { LooseUnit } from './units.ts';

interface BowlingParts {
  context: WorldContext;
  groupPools: LooseUnit[][];
  collectSurroundings: (body: RigidBody) => void;
  poseBody: PoseBody;
}

/** кегли: считает сбитые, объявляет страйк и через 8 секунд ставит всё обратно */
export function createBowling({ context, groupPools, collectSurroundings, poseBody }: BowlingParts) {
  const { citySound: sound, toast } = context;
  const bowling = {
    /** сколько лежало при прошлом объявлении; меньше нуля: секунды до расстановки */
    announced: 0,
    fallenBefore: 0,
    settleTime: 0,
    pinCount: 0,
    fallenCount: 0,
  };
  const getPinUnits = () => groupPools[groupIndexByKind[17]];
  const resetPins = () => {
    const pinUnits = getPinUnits();
    const bowlUnit = groupPools[groupIndexByKind[16]][0];
    for (const unit of [...pinUnits, bowlUnit]) {
      if (unit.on) {
        const body = unit.b[0];
        body.yaw(0, 0, 0).put(body.homeX, 0.15 + restHeights[unit.group.kind], body.homeZ);
        body.up = false;
        collectSurroundings(body);
        poseBody(body, 1);
      }
    }
    if (pinUnits[0].on) {
      toast('Кегли снова стоят');
    }
  };
  const countPins = () => {
    let pinCount = 0;
    let fallenCount = 0;
    for (const unit of getPinUnits()) {
      const pin = unit.b[0];
      if (unit.on) {
        pinCount++;
        if (pin.rotation[4] < 0.6 || Math.abs(pin.x - pin.homeX) + Math.abs(pin.z - pin.homeZ) > 0.9) {
          fallenCount++;
        }
      }
    }
    bowling.pinCount = pinCount;
    bowling.fallenCount = fallenCount;
  };
  const updateBowling = (dt: number) => {
    if (bowling.announced < 0) {
      if ((bowling.announced += dt) >= 0) {
        bowling.announced = 0;
        resetPins();
      }
      return;
    }
    countPins();
    if (!(bowling.pinCount < 9)) {
      if (bowling.fallenCount != bowling.fallenBefore) {
        bowling.fallenBefore = bowling.fallenCount;
        bowling.settleTime = 0;
        return;
      }
      if (!(!bowling.fallenCount || bowling.fallenCount == bowling.announced || (bowling.settleTime += dt) < 1.4)) {
        if (bowling.fallenCount < bowling.pinCount) {
          bowling.announced = bowling.fallenCount;
          toast('Сбито ' + bowling.fallenCount + ' из ' + bowling.pinCount + '. Добей шаром остальные');
        } else {
          toast(bowling.announced ? 'Добито! Лежат все ' + bowling.pinCount : 'Страйк! Все ' + bowling.pinCount + ' одним ударом');
          bowling.announced = -8;
          if (sound.ouch) {
            sound.ouch(0.9);
          }
        }
      }
    }
  };
  return { bowling, updateBowling };
}
