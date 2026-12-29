/** спящие предметы просыпаются, когда их задевает идущий человек или едущая машина */
export const createWaking = ({ physics, bodies }) => {
  const isTouchedByPerson = (body) => {
    const radius = body.T.R;
    for (let i = 0; i < physics.men.n; i++) {
      const person = physics.men[i];
      const dx = person.x - body.x;
      const dz = person.z - body.z;
      const reach = radius * 0.8 + person.r;
      if (
        dx * dx + dz * dz < reach * reach &&
        person.vx * person.vx + person.vz * person.vz > 0.04 &&
        person.y < body.y + radius &&
        (person.me || body.T.m < 7)
      ) {
        return true;
      }
    }
    return false;
  };
  const isTouchedByVehicle = (body) => {
    const radius = body.T.R;
    for (let i = 0; i < physics.kin.n; i++) {
      const vehicle = physics.kin[i];
      if (vehicle.vx * vehicle.vx + vehicle.vz * vehicle.vz < 0.2) {
        continue;
      }
      const dx = body.x - vehicle.x;
      const dz = body.z - vehicle.z;
      const lateral = dx * vehicle.s - dz * vehicle.c;
      const along = dx * vehicle.c + dz * vehicle.s;
      if (Math.abs(lateral) < vehicle.hu + radius + 0.1 && Math.abs(along) < vehicle.hv + radius * 0.7) {
        return true;
      }
    }
    return false;
  };
  const wakeTouched = () => {
    for (const body of bodies) {
      if (body.on && !body.up && (isTouchedByPerson(body) || isTouchedByVehicle(body))) {
        body.wake();
      }
    }
  };
  return wakeTouched;
};

/** тяжёлые предметы не пускают игрока сквозь себя: возвращает поправленное место */
export const createPushOut = (bodies) => {
  const pushResult = [0, 0];
  const pushOut = (x, y, feetY) => {
    for (const body of bodies) {
      if (!body.on || body.T.m < 8 || body.y - body.T.R > feetY + 1.2 || body.y + body.T.R < feetY) {
        continue;
      }
      const dx = x - body.x;
      const dy = y + body.z;
      const reach = 0.3 + Math.min(0.36, body.T.R * 0.55);
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < reach * reach && distanceSq > 0.000001) {
        const distance = Math.sqrt(distanceSq);
        const pushScale = ((reach - distance) * (body.T.m > 15 ? 0.55 : 0.3)) / distance;
        x += dx * pushScale;
        y += dy * pushScale;
      }
    }
    pushResult[0] = x;
    pushResult[1] = y;
    return pushResult;
  };
  return pushOut;
};
