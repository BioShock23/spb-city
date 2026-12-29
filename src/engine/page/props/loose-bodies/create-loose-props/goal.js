import { groupIndexByKind } from '../kit.js';
import { looseBodyTypes } from '../loose-body-types.js';

/** ворота: мяч или арбуз внутри считается голом, сетка его тормозит */
export function createGoal({ context, groupPools, bodies }) {
  const { SN: sound, toast } = context;
  let goalCount = 0;
  let wasInGoal = 0;
  const updateGoal = () => {
    const unit = groupPools[groupIndexByKind[15]][0];
    if (!unit.on) {
      return;
    }
    const goalBody = unit.b[0];
    const rotation = goalBody.R;
    let isInside = 0;
    for (const body of bodies) {
      if (!body.on || !body.up || !(body.T === looseBodyTypes.ball[0] || body.T === looseBodyTypes.mel[0])) {
        continue;
      }
      const dx = body.x - goalBody.x;
      const dy = body.y - goalBody.y;
      const dz = body.z - goalBody.z;
      const localX = rotation[0] * dx + rotation[3] * dy + rotation[6] * dz;
      const localY = rotation[1] * dx + rotation[4] * dy + rotation[7] * dz;
      const localZ = rotation[2] * dx + rotation[5] * dy + rotation[8] * dz;
      if (Math.abs(localX) < 1.1 && Math.abs(localY) < 0.6 && localZ > -0.36 && localZ < 0.2) {
        isInside = 1;
        body.vx *= 0.9;
        body.vz *= 0.9;
        body.wx *= 0.94;
        body.wz *= 0.94;
      }
    }
    if (isInside && !wasInGoal) {
      goalCount++;
      toast(goalCount == 1 ? 'Гол! 1:0 в пользу Петербурга' : 'Гол! ' + goalCount + ':0');
      if (sound.ouch) {
        sound.ouch(0.2);
      }
    }
    wasInGoal = isInside ? 1 : Math.max(0, wasInGoal - 0.02);
  };
  return updateGoal;
}
